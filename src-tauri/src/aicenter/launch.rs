// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! Launch planning and execution (PRD §2.2 / §2.3 / §2.6 external terminal).
//!
//! Only applications already in the registry can be launched, by id. Commands are
//! always argv arrays; no user-supplied text is ever interpreted by a shell.
use super::AppRecord;
use super::error::{AppError, AppResult};
use crate::aicenter::detection::windows::APPS_FOLDER_PREFIX;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, PartialEq)]
pub struct LaunchPlan {
    pub program: String,
    pub args: Vec<String>,
    pub cwd: Option<PathBuf>,
    /// True when `program` *is* the application, so its PID is worth tracking.
    /// False when we only hand off to a launcher (explorer, a terminal, gio).
    pub track: bool,
    /// Windows: hide the console of the helper process (`cmd /c start …`).
    pub hide_console: bool,
}

/// What exists on this machine, discovered at runtime (kept separate for testability).
#[derive(Debug, Clone, Default)]
pub struct LaunchEnv {
    pub platform: String,
    pub has_windows_terminal: bool,
    /// Linux terminal emulator and the flag that introduces the command to run.
    pub linux_terminal: Option<(String, String)>,
    pub has_gio: bool,
    pub preferred_terminal: String,
}

fn plan_terminal(app: &AppRecord, path: &str, env: &LaunchEnv) -> AppResult<LaunchPlan> {
    // argv of the tool to run inside the terminal
    let inner: Vec<String> = match (app.platform.as_str(), app.wsl_distro.as_deref()) {
        ("wsl", Some(d)) => vec![
            "wsl.exe".into(),
            "-d".into(),
            d.into(),
            "--".into(),
            "bash".into(),
            "-lic".into(),
            path.into(),
        ],
        ("wsl", None) => {
            return Err(AppError::Launch(
                "WSL application without a distribution".into(),
            ))
        }
        _ => vec![path.into()],
    };
    if env.platform == "windows" {
        let pref = env.preferred_terminal.to_lowercase();
        let use_wt = env.has_windows_terminal && !matches!(pref.as_str(), "cmd" | "conhost");
        if use_wt {
            // wt treats ';' as a command separator; quotes would break its parser.
            let title: String = app
                .name
                .chars()
                .filter(|c| !matches!(c, ';' | '"'))
                .collect();
            let mut args = vec!["new-tab".into(), "--title".into(), title];
            if app.platform != "wsl" {
                args.extend(["cmd.exe".into(), "/k".into()]);
            }
            args.extend(inner);
            return Ok(LaunchPlan {
                program: "wt.exe".into(),
                args,
                cwd: None,
                track: false,
                hide_console: false,
            });
        }
        // `start` takes its first *quoted* argument as the window title; an empty
        // argument is always emitted as "" so the program is never mistaken for it.
        let mut args = vec!["/c".into(), "start".into(), String::new()];
        if app.platform != "wsl" {
            args.extend(["cmd.exe".into(), "/k".into()]);
        }
        args.extend(inner);
        return Ok(LaunchPlan {
            program: "cmd.exe".into(),
            args,
            cwd: None,
            track: false,
            hide_console: true,
        });
    }
    let (term, flag) = env.linux_terminal.clone().ok_or_else(|| {
        AppError::Launch("no terminal emulator found; set one in Settings".into())
    })?;
    // Keep the terminal open after the tool exits (like `cmd /k` on Windows).
    // The tool path is passed as $0 — data, never spliced into the script text.
    let mut args = vec![
        flag,
        "sh".into(),
        "-c".into(),
        r#""$0"; exec "${SHELL:-/bin/sh}" -i"#.into(),
    ];
    args.extend(inner);
    Ok(LaunchPlan {
        program: term,
        args,
        cwd: None,
        track: false,
        hide_console: false,
    })
}

pub fn plan(app: &AppRecord, env: &LaunchEnv) -> AppResult<LaunchPlan> {
    let path = app
        .executable_path
        .as_deref()
        .ok_or_else(|| AppError::Launch(format!("'{}' has no executable path", app.name)))?;
    let wants_terminal = app.kind == "cli"
        || (app.kind == "local_runtime"
            && !path.starts_with(APPS_FOLDER_PREFIX)
            && !path.ends_with(".desktop"));
    if app.platform == "wsl" || wants_terminal {
        return plan_terminal(app, path, env);
    }
    if path.starts_with(APPS_FOLDER_PREFIX) {
        return Ok(LaunchPlan {
            program: "explorer.exe".into(),
            args: vec![path.into()],
            cwd: None,
            track: false,
            hide_console: false,
        });
    }
    if path.ends_with(".desktop") {
        if !env.has_gio {
            return Err(AppError::Launch(
                "'gio' is required to open .desktop entries".into(),
            ));
        }
        return Ok(LaunchPlan {
            program: "gio".into(),
            args: vec!["launch".into(), path.into()],
            cwd: None,
            track: false,
            hide_console: false,
        });
    }
    if !Path::new(path).is_file() {
        return Err(AppError::Launch(format!("executable not found: {path}")));
    }
    Ok(LaunchPlan {
        program: path.into(),
        args: vec![],
        cwd: Path::new(path).parent().map(Path::to_path_buf),
        track: true,
        hide_console: false,
    })
}

fn on_path(name: &str) -> bool {
    crate::aicenter::detection::paths::find_binary(&crate::aicenter::detection::paths::search_dirs(&[]), name).is_some()
}

/// Probe the machine for terminals / launchers.
pub fn discover_env(preferred_terminal: &str) -> LaunchEnv {
    let platform = crate::aicenter::system::platform().to_string();
    let mut env = LaunchEnv {
        platform: platform.clone(),
        preferred_terminal: preferred_terminal.trim().to_string(),
        ..Default::default()
    };
    if platform == "windows" {
        env.has_windows_terminal = on_path("wt");
    } else {
        env.has_gio = on_path("gio");
        let known: [(&str, &str); 7] = [
            ("x-terminal-emulator", "-e"),
            ("gnome-terminal", "--"),
            ("konsole", "-e"),
            ("xfce4-terminal", "-x"),
            ("qterminal", "-e"),
            ("kitty", "--"),
            ("xterm", "-e"),
        ];
        let pref = env.preferred_terminal.clone();
        env.linux_terminal = known
            .iter()
            .filter(|(t, _)| pref.is_empty() || *t == pref)
            .chain(known.iter())
            .find(|(t, _)| on_path(t))
            .map(|(t, f)| (t.to_string(), f.to_string()));
    }
    env
}

#[derive(Debug)]
pub struct Spawned {
    pub pid: Option<u32>,
    pub child: Option<tokio::process::Child>,
}

pub fn spawn(plan: &LaunchPlan) -> AppResult<Spawned> {
    let mut cmd = tokio::process::Command::new(&plan.program);
    cmd.args(&plan.args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    if let Some(cwd) = &plan.cwd {
        cmd.current_dir(cwd);
    }
    #[cfg(windows)]
    if plan.hide_console {
        cmd.creation_flags(crate::aicenter::detection::exec::CREATE_NO_WINDOW);
    }
    let child = cmd
        .spawn()
        .map_err(|e| AppError::Launch(format!("{}: {e}", plan.program)))?;
    let pid = child.id();
    Ok(Spawned {
        pid,
        child: plan.track.then_some(child),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rec(kind: &str, platform: &str, distro: Option<&str>, path: &str) -> AppRecord {
        AppRecord {
            id: "1".into(),
            name: "Tool".into(),
            kind: kind.into(),
            platform: platform.into(),
            wsl_distro: distro.map(Into::into),
            executable_path: Some(path.into()),
        }
    }

    fn win(wt: bool) -> LaunchEnv {
        LaunchEnv {
            platform: "windows".into(),
            has_windows_terminal: wt,
            ..Default::default()
        }
    }

    #[test]
    fn windows_store_app_uses_explorer() {
        let p = plan(
            &rec(
                "desktop",
                "windows",
                None,
                r"shell:AppsFolder\OpenAI.ChatGPT!App",
            ),
            &win(true),
        )
        .unwrap();
        assert_eq!(p.program, "explorer.exe");
        assert_eq!(p.args, vec![r"shell:AppsFolder\OpenAI.ChatGPT!App"]);
        assert!(!p.track);
    }

    #[test]
    fn windows_cli_in_windows_terminal_and_fallback() {
        let app = rec(
            "cli",
            "windows",
            None,
            r"C:\Users\me\AppData\Roaming\npm\claude.cmd",
        );
        let p = plan(&app, &win(true)).unwrap();
        assert_eq!(p.program, "wt.exe");
        assert_eq!(
            p.args,
            vec![
                "new-tab",
                "--title",
                "Tool",
                "cmd.exe",
                "/k",
                r"C:\Users\me\AppData\Roaming\npm\claude.cmd"
            ]
        );
        let p = plan(&app, &win(false)).unwrap();
        assert_eq!(p.program, "cmd.exe");
        assert_eq!(
            p.args[..6],
            [
                "/c",
                "start",
                "",
                "cmd.exe",
                "/k",
                r"C:\Users\me\AppData\Roaming\npm\claude.cmd"
            ]
        );
        assert!(p.hide_console);
    }

    #[test]
    fn wsl_cli_runs_inside_distro() {
        let p = plan(
            &rec(
                "cli",
                "wsl",
                Some("kali-linux"),
                "/home/k/.local/bin/claude",
            ),
            &win(true),
        )
        .unwrap();
        assert_eq!(
            p.args,
            vec![
                "new-tab",
                "--title",
                "Tool",
                "wsl.exe",
                "-d",
                "kali-linux",
                "--",
                "bash",
                "-lic",
                "/home/k/.local/bin/claude"
            ]
        );
    }

    #[test]
    fn linux_paths() {
        let env = LaunchEnv {
            platform: "linux".into(),
            has_gio: true,
            linux_terminal: Some(("xterm".into(), "-e".into())),
            ..Default::default()
        };
        let p = plan(
            &rec(
                "desktop",
                "linux",
                None,
                "/usr/share/applications/jan.desktop",
            ),
            &env,
        )
        .unwrap();
        assert_eq!((p.program.as_str(), p.args.len()), ("gio", 2));
        let p = plan(&rec("cli", "linux", None, "/usr/bin/aider"), &env).unwrap();
        assert_eq!(p.program, "xterm");
        assert_eq!(
            p.args,
            vec![
                "-e",
                "sh",
                "-c",
                r#""$0"; exec "${SHELL:-/bin/sh}" -i"#,
                "/usr/bin/aider"
            ]
        );
        let no_term = LaunchEnv {
            platform: "linux".into(),
            ..Default::default()
        };
        assert_eq!(
            plan(&rec("cli", "linux", None, "/usr/bin/aider"), &no_term)
                .unwrap_err()
                .code(),
            "launch"
        );
    }

    #[test]
    fn direct_executable_is_tracked_and_must_exist() {
        let f = tempfile::NamedTempFile::new().unwrap();
        let env = LaunchEnv {
            platform: "linux".into(),
            ..Default::default()
        };
        let p = plan(
            &rec("desktop", "linux", None, &f.path().to_string_lossy()),
            &env,
        )
        .unwrap();
        assert!(p.track);
        assert_eq!(p.cwd.as_deref(), f.path().parent());
        assert!(plan(&rec("desktop", "linux", None, "/nope/app"), &env).is_err());
    }
}
