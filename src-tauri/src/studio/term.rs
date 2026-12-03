//! Embedded terminal sessions (real PTY: ConPTY on Windows, openpty on Linux/macOS).
//!
//! Only shells from a fixed list can be started (PowerShell 7, Windows PowerShell, CMD, WSL
//! distributions found by Developer Tools; bash/zsh/sh elsewhere). GhostCoder never types
//! anything into a session: every keystroke comes from the user.
use crate::aicenter::devtools::DevTool;
use crate::aicenter::error::{AppError, AppResult};
#[cfg(not(any(target_os = "android", target_os = "ios")))]
use portable_pty::{native_pty_system, Child, CommandBuilder, MasterPty, PtySize};
use serde::Serialize;
use std::collections::HashMap;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Mutex;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ShellInfo {
    pub id: String,
    pub name: String,
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
pub struct Session {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    child: Box<dyn Child + Send + Sync>,
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
#[derive(Default)]
pub struct Terminals {
    next: AtomicU32,
    sessions: Mutex<HashMap<u32, Session>>,
}

/// Shells the user can open, from the latest Developer Tools detection (Windows) or PATH.
pub fn available(tools: &[DevTool]) -> Vec<ShellInfo> {
    let mut out = Vec::new();
    if cfg!(windows) {
        for id in ["pwsh", "powershell", "cmd"] {
            if let Some(t) = tools.iter().find(|t| t.id == id && t.installed) {
                out.push(ShellInfo { id: t.id.clone(), name: t.name.clone() });
            }
        }
        for t in tools.iter().filter(|t| t.kind == "wsl" && t.installed) {
            out.push(ShellInfo { id: t.id.clone(), name: format!("WSL · {}", t.name) });
        }
    } else {
        let dirs = crate::aicenter::detection::paths::search_dirs(&[]);
        for sh in ["bash", "zsh", "fish", "sh"] {
            if crate::aicenter::detection::paths::find_binary(&dirs, sh).is_some() {
                out.push(ShellInfo { id: sh.into(), name: sh.into() });
            }
        }
    }
    out
}

/// Program + args for a shell id. Unknown ids are refused.
pub fn command_for(id: &str, tools: &[DevTool], cwd: &Path) -> AppResult<(PathBuf, Vec<String>)> {
    if cfg!(windows) {
        let t = tools
            .iter()
            .find(|t| t.id == id && t.installed && (t.kind == "shell" || t.kind == "wsl"))
            .ok_or_else(|| AppError::NotFound(format!("shell {id}; open Developer Tools to detect shells")))?;
        let exe = PathBuf::from(t.path.clone().ok_or_else(|| AppError::Launch("no executable".into()))?);
        let args = match (&t.kind[..], &t.distro) {
            ("wsl", Some(d)) => vec!["-d".into(), d.clone(), "--cd".into(), cwd.to_string_lossy().into()],
            (_, _) if id == "pwsh" || id == "powershell" => vec!["-NoLogo".into()],
            _ => vec![],
        };
        Ok((exe, args))
    } else {
        if !["bash", "zsh", "fish", "sh"].contains(&id) {
            return Err(AppError::NotFound(format!("shell {id}")));
        }
        let dirs = crate::aicenter::detection::paths::search_dirs(&[]);
        let exe = crate::aicenter::detection::paths::find_binary(&dirs, id).ok_or_else(|| AppError::NotFound(id.into()))?;
        Ok((exe, vec![]))
    }
}

/// Decodes UTF-8 across chunk boundaries: incomplete trailing bytes wait for the next chunk.
pub fn decode_chunk(carry: &mut Vec<u8>, chunk: &[u8]) -> String {
    carry.extend_from_slice(chunk);
    let valid_up_to = match std::str::from_utf8(carry) {
        Ok(_) => carry.len(),
        Err(e) if e.error_len().is_none() => e.valid_up_to(), // incomplete sequence at the end
        Err(_) => carry.len(),                                 // invalid bytes: decode lossily
    };
    let out = String::from_utf8_lossy(&carry[..valid_up_to]).into_owned();
    carry.drain(..valid_up_to);
    out
}

#[cfg(not(any(target_os = "android", target_os = "ios")))]
impl Terminals {
    #[allow(clippy::too_many_arguments)]
    /// Starts a shell in `cwd`. `on_data` receives output; `on_exit` runs once when it ends.
    pub fn open(
        &self,
        program: &Path,
        args: &[String],
        cwd: &Path,
        cols: u16,
        rows: u16,
        on_data: impl Fn(String) + Send + 'static,
        on_exit: impl FnOnce() + Send + 'static,
    ) -> AppResult<u32> {
        let size = PtySize { rows: rows.clamp(4, 500), cols: cols.clamp(10, 1000), pixel_width: 0, pixel_height: 0 };
        let pair = native_pty_system().openpty(size).map_err(|e| AppError::Launch(e.to_string()))?;
        let mut cmd = CommandBuilder::new(program);
        cmd.args(args);
        cmd.cwd(cwd);
        cmd.env("TERM", "xterm-256color");
        cmd.env("COLORTERM", "truecolor");
        let child = pair.slave.spawn_command(cmd).map_err(|e| AppError::Launch(e.to_string()))?;
        drop(pair.slave);
        let mut reader = pair.master.try_clone_reader().map_err(|e| AppError::Launch(e.to_string()))?;
        let writer = pair.master.take_writer().map_err(|e| AppError::Launch(e.to_string()))?;
        let id = self.next.fetch_add(1, Ordering::Relaxed) + 1;
        std::thread::spawn(move || {
            let mut buf = [0u8; 8192];
            let mut carry = Vec::new();
            loop {
                match reader.read(&mut buf) {
                    Ok(0) | Err(_) => break,
                    Ok(n) => {
                        let s = decode_chunk(&mut carry, &buf[..n]);
                        if !s.is_empty() {
                            on_data(s);
                        }
                    }
                }
            }
            on_exit();
        });
        self.sessions.lock().unwrap_or_else(|e| e.into_inner()).insert(id, Session { master: pair.master, writer, child });
        Ok(id)
    }

    pub fn write(&self, id: u32, data: &str) -> AppResult<()> {
        let mut s = self.sessions.lock().unwrap_or_else(|e| e.into_inner());
        let sess = s.get_mut(&id).ok_or_else(|| AppError::NotFound(format!("terminal {id}")))?;
        sess.writer.write_all(data.as_bytes()).and_then(|_| sess.writer.flush()).map_err(|e| AppError::Launch(e.to_string()))
    }

    pub fn resize(&self, id: u32, cols: u16, rows: u16) -> AppResult<()> {
        let s = self.sessions.lock().unwrap_or_else(|e| e.into_inner());
        let sess = s.get(&id).ok_or_else(|| AppError::NotFound(format!("terminal {id}")))?;
        sess.master
            .resize(PtySize { rows: rows.clamp(4, 500), cols: cols.clamp(10, 1000), pixel_width: 0, pixel_height: 0 })
            .map_err(|e| AppError::Launch(e.to_string()))
    }

    pub fn close(&self, id: u32) {
        if let Some(mut sess) = self.sessions.lock().unwrap_or_else(|e| e.into_inner()).remove(&id) {
            let _ = sess.child.kill();
        }
    }

    pub fn close_all(&self) {
        let ids: Vec<u32> = self.sessions.lock().unwrap_or_else(|e| e.into_inner()).keys().copied().collect();
        for id in ids {
            self.close(id);
        }
    }
}

/// Phones have no shells a sandboxed app may start: the terminal is a desktop feature.
#[cfg(any(target_os = "android", target_os = "ios"))]
#[derive(Default)]
pub struct Terminals;

#[cfg(any(target_os = "android", target_os = "ios"))]
impl Terminals {
    #[allow(clippy::too_many_arguments)]
    pub fn open(&self, _program: &Path, _args: &[String], _cwd: &Path, _cols: u16, _rows: u16, _on_data: impl Fn(String) + Send + 'static, _on_exit: impl FnOnce() + Send + 'static) -> AppResult<u32> {
        Err(AppError::Launch("terminals are available in the desktop app".into()))
    }
    pub fn write(&self, _id: u32, _data: &str) -> AppResult<()> {
        Ok(())
    }
    pub fn resize(&self, _id: u32, _cols: u16, _rows: u16) -> AppResult<()> {
        Ok(())
    }
    pub fn close(&self, _id: u32) {}
    pub fn close_all(&self) {}
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc;
    use std::time::Duration;

    #[test]
    fn utf8_split_across_chunks_is_kept_whole() {
        let mut carry = Vec::new();
        let bytes = "ə✓".as_bytes();
        let a = decode_chunk(&mut carry, &bytes[..1]);
        let b = decode_chunk(&mut carry, &bytes[1..]);
        assert_eq!(format!("{a}{b}"), "ə✓");
        assert!(carry.is_empty());
    }

    #[test]
    fn unknown_shells_are_refused() {
        assert!(command_for("rm -rf /", &[], Path::new("/")).is_err());
    }

    #[cfg(unix)]
    #[test]
    fn a_real_shell_echoes_input() {
        let t = Terminals::default();
        let (tx, rx) = mpsc::channel::<String>();
        let d = tempfile::tempdir().unwrap();
        let (exe, args) = command_for("sh", &[], d.path()).unwrap();
        let id = t.open(&exe, &args, d.path(), 80, 24, move |s| { let _ = tx.send(s); }, || {}).unwrap();
        t.write(id, "echo ghost_$((40+2))\n").unwrap();
        let mut seen = String::new();
        let until = std::time::Instant::now() + Duration::from_secs(5);
        while std::time::Instant::now() < until && !seen.contains("ghost_42") {
            if let Ok(s) = rx.recv_timeout(Duration::from_millis(200)) { seen.push_str(&s); }
        }
        assert!(seen.contains("ghost_42"), "{seen}");
        t.resize(id, 100, 30).unwrap();
        t.close(id);
        assert!(t.write(id, "x").is_err());
    }
}
