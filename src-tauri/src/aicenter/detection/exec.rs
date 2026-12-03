// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! Running helper processes with a timeout and (on Windows) without a console window.
use std::ffi::OsStr;
use std::process::Stdio;
use std::time::Duration;

#[cfg(windows)]
pub const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug)]
pub struct Captured {
    pub success: bool,
    pub stdout: Vec<u8>,
    pub stderr: Vec<u8>,
}

/// Run `program args…`, capture output, kill it if it exceeds `timeout`.
/// Arguments are passed as an argv array — never through a shell string.
pub async fn run_capture<S: AsRef<OsStr>>(
    program: S,
    args: &[&str],
    timeout: Duration,
) -> Result<Captured, String> {
    let program = program.as_ref();
    let mut cmd = tokio::process::Command::new(program);
    cmd.args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    let child = cmd
        .spawn()
        .map_err(|e| format!("{}: {e}", program.to_string_lossy()))?;
    match tokio::time::timeout(timeout, child.wait_with_output()).await {
        Ok(Ok(out)) => Ok(Captured {
            success: out.status.success(),
            stdout: out.stdout,
            stderr: out.stderr,
        }),
        Ok(Err(e)) => Err(format!("{}: {e}", program.to_string_lossy())),
        Err(_) => Err(format!(
            "{}: timed out after {}s",
            program.to_string_lossy(),
            timeout.as_secs()
        )),
    }
}

/// Extract a version such as `1.2.3` / `v0.4.0-beta` from `--version` output.
pub fn parse_version(output: &str) -> Option<String> {
    for token in output.split(|c: char| c.is_whitespace() || c == ',' || c == '(' || c == ')') {
        let t = token.trim_start_matches(['v', 'V']);
        let mut parts = t.split('.');
        let first = parts.next().unwrap_or("");
        let second = parts.next();
        let starts_digit = |p: &str| p.chars().next().is_some_and(|c| c.is_ascii_digit());
        if !first.is_empty()
            && first.chars().all(|c| c.is_ascii_digit())
            && second.is_some_and(starts_digit)
        {
            return Some(t.chars().take(40).collect());
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn version_parsing() {
        assert_eq!(
            parse_version("2.0.14 (Claude Code)").as_deref(),
            Some("2.0.14")
        );
        assert_eq!(parse_version("codex-cli 0.46.0").as_deref(), Some("0.46.0"));
        assert_eq!(
            parse_version("ollama version is 0.12.3").as_deref(),
            Some("0.12.3")
        );
        assert_eq!(parse_version("aider v0.86.1").as_deref(), Some("0.86.1"));
        assert_eq!(parse_version("Python 3").as_deref(), None);
        assert_eq!(parse_version("no version here").as_deref(), None);
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn run_capture_times_out() {
        let r = run_capture("sleep", &["5"], Duration::from_millis(200)).await;
        assert!(r.unwrap_err().contains("timed out"));
        let ok = run_capture("echo", &["hi"], Duration::from_secs(5))
            .await
            .unwrap();
        assert!(ok.success);
        assert_eq!(String::from_utf8_lossy(&ok.stdout).trim(), "hi");
    }
}
