// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! PATH / well-known-directory lookup for CLI agents and runtimes.
use super::exec::{parse_version, run_capture};
use super::known::all_binaries;
use super::model::{Candidate, DetectorOutput};
use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::time::Duration;

fn home() -> Option<PathBuf> {
    std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" }).map(PathBuf::from)
}

/// PATH entries + common per-user install locations + user-configured folders.
pub fn search_dirs(extra: &[PathBuf]) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = std::env::var_os("PATH")
        .map(|p| std::env::split_paths(&p).collect())
        .unwrap_or_default();
    if let Some(h) = home() {
        if cfg!(windows) {
            dirs.push(h.join(".local").join("bin")); // Claude Code native installer
            dirs.push(h.join(".bun").join("bin"));
        } else {
            for d in [
                ".local/bin",
                ".npm-global/bin",
                ".cargo/bin",
                ".bun/bin",
                ".opencode/bin",
            ] {
                dirs.push(h.join(d));
            }
        }
    }
    if cfg!(windows) {
        if let Some(appdata) = std::env::var_os("APPDATA") {
            dirs.push(PathBuf::from(appdata).join("npm"));
        }
        if let Some(local) = std::env::var_os("LOCALAPPDATA") {
            dirs.push(PathBuf::from(&local).join("Programs").join("Ollama"));
        }
    } else {
        dirs.push(PathBuf::from("/usr/local/bin"));
        dirs.push(PathBuf::from("/usr/bin"));
    }
    dirs.extend(extra.iter().cloned());

    let mut seen = HashSet::new();
    dirs.into_iter()
        .filter(|d| !d.as_os_str().is_empty() && seen.insert(d.clone()))
        .collect()
}

#[cfg(unix)]
fn is_executable(p: &Path) -> bool {
    use std::os::unix::fs::PermissionsExt;
    p.metadata()
        .map(|m| m.is_file() && m.permissions().mode() & 0o111 != 0)
        .unwrap_or(false)
}

#[cfg(not(unix))]
fn is_executable(p: &Path) -> bool {
    p.is_file()
}

/// First match for `name` across `dirs` (Windows: tries .exe, .cmd, .bat).
pub fn find_binary(dirs: &[PathBuf], name: &str) -> Option<PathBuf> {
    let exts: &[&str] = if cfg!(windows) {
        &[".exe", ".cmd", ".bat"]
    } else {
        &[""]
    };
    dirs.iter()
        .flat_map(|d| exts.iter().map(move |e| d.join(format!("{name}{e}"))))
        .find(|p| is_executable(p))
}

/// Detect known binaries on this host and read their versions concurrently.
pub async fn detect(platform: &'static str, extra: &[PathBuf]) -> DetectorOutput {
    let dirs = search_dirs(extra);
    let mut out = DetectorOutput::default();
    out.log
        .push(format!("path: searching {} folders", dirs.len()));

    let mut found = Vec::new();
    for (bin, app) in all_binaries() {
        if let Some(path) = find_binary(&dirs, bin) {
            found.push(Candidate::new(
                app,
                platform,
                path.to_string_lossy().into_owned(),
                "path",
                false,
            ));
        }
    }

    let mut set = tokio::task::JoinSet::new();
    for (i, c) in found.iter().enumerate() {
        let path = c.path.clone();
        set.spawn(async move {
            (
                i,
                run_capture(&path, &["--version"], Duration::from_secs(10)).await,
            )
        });
    }
    while let Some(Ok((i, res))) = set.join_next().await {
        match res {
            Ok(cap) => {
                let text = format!(
                    "{}\n{}",
                    String::from_utf8_lossy(&cap.stdout),
                    String::from_utf8_lossy(&cap.stderr)
                );
                found[i].version = parse_version(&text);
            }
            Err(e) => out.log.push(format!("version check failed: {e}")),
        }
    }
    out.candidates = found;
    out.scopes.add(platform, None);
    out
}

#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt;

    #[test]
    fn finds_only_executables() {
        let dir = tempfile::tempdir().unwrap();
        let exe = dir.path().join("claude");
        std::fs::write(&exe, "#!/bin/sh\necho 1.2.3\n").unwrap();
        std::fs::set_permissions(&exe, std::fs::Permissions::from_mode(0o755)).unwrap();
        std::fs::write(dir.path().join("codex"), "not executable").unwrap();
        let dirs = vec![dir.path().to_path_buf()];
        assert_eq!(find_binary(&dirs, "claude"), Some(exe));
        assert_eq!(find_binary(&dirs, "codex"), None);
    }

    #[tokio::test]
    async fn detect_reads_versions() {
        let dir = tempfile::tempdir().unwrap();
        let exe = dir.path().join("gemini");
        std::fs::write(&exe, "#!/bin/sh\necho 0.9.1\n").unwrap();
        std::fs::set_permissions(&exe, std::fs::Permissions::from_mode(0o755)).unwrap();
        let out = detect("linux", &[dir.path().to_path_buf()]).await;
        let g = out
            .candidates
            .iter()
            .find(|c| c.key == "gemini-cli" && c.path == exe.to_string_lossy())
            .unwrap();
        assert_eq!(g.version.as_deref(), Some("0.9.1"));
    }
}
