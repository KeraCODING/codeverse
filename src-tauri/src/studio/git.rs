//! Real Git for the open workspace: status, diff, stage, commit, branches, log, pull, push.
//! Only these fixed sub-commands run; file paths are workspace-relative and validated, branch
//! names are checked, and Git never prompts (credentials come from the user's Git setup).
use crate::aicenter::detection::paths::{find_binary, search_dirs};
use crate::aicenter::error::{AppError, AppResult};
use serde::Serialize;
use std::path::Path;
use std::time::Duration;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct FileStatus {
    pub path: String,
    pub index: String,
    pub worktree: String,
}

#[derive(Debug, Clone, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub is_repo: bool,
    pub branch: Option<String>,
    pub upstream: Option<String>,
    pub ahead: u32,
    pub behind: u32,
    pub files: Vec<FileStatus>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Commit {
    pub hash: String,
    pub author: String,
    pub date: String,
    pub subject: String,
}

pub async fn git(root: &Path, args: &[&str], secs: u64) -> AppResult<String> {
    let exe = find_binary(&search_dirs(&[]), "git").ok_or_else(|| AppError::NotFound("git is not installed".into()))?;
    let mut cmd = tokio::process::Command::new(exe);
    cmd.args(args).current_dir(root).env("GIT_TERMINAL_PROMPT", "0").env("LC_ALL", "C").kill_on_drop(true);
    cmd.stdin(std::process::Stdio::null());
    #[cfg(windows)]
    cmd.creation_flags(0x0800_0000);
    let out = tokio::time::timeout(Duration::from_secs(secs), cmd.output())
        .await
        .map_err(|_| AppError::Launch("git timed out".into()))?
        .map_err(|e| AppError::Launch(e.to_string()))?;
    if out.status.success() {
        Ok(String::from_utf8_lossy(&out.stdout).into_owned())
    } else {
        let msg = String::from_utf8_lossy(&out.stderr).trim().to_string();
        Err(AppError::Launch(if msg.is_empty() { format!("git {} failed", args.first().unwrap_or(&"")) } else { msg }))
    }
}

pub fn valid_branch(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 200
        && !name.starts_with(['-', '/', '.'])
        && !name.ends_with(['/', '.'])
        && !name.contains("..")
        && !name.contains("@{")
        && name.chars().all(|c| c.is_ascii_alphanumeric() || "-_./".contains(c))
}

fn valid_rel(p: &str) -> bool {
    !p.is_empty() && !p.starts_with(['-', '/', '\\']) && !p.split(['/', '\\']).any(|s| s == "..") && !p.contains(':') && !p.contains('\0')
}

/// Parses `git status --porcelain=v1 -b`.
pub fn parse_status(text: &str) -> Status {
    let mut st = Status { is_repo: true, ..Default::default() };
    for line in text.lines() {
        if let Some(head) = line.strip_prefix("## ") {
            let (names, counts) = head.split_once(" [").map(|(a, b)| (a, Some(b.trim_end_matches(']')))).unwrap_or((head, None));
            let (br, up) = names.split_once("...").map(|(a, b)| (a, Some(b))).unwrap_or((names, None));
            st.branch = Some(br.trim_start_matches("No commits yet on ").to_string());
            st.upstream = up.map(str::to_string);
            for part in counts.unwrap_or("").split(", ") {
                if let Some(n) = part.strip_prefix("ahead ") {
                    st.ahead = n.parse().unwrap_or(0);
                }
                if let Some(n) = part.strip_prefix("behind ") {
                    st.behind = n.parse().unwrap_or(0);
                }
            }
        } else if line.len() > 3 {
            let path = line[3..].rsplit(" -> ").next().unwrap_or("").trim_matches('"').to_string();
            st.files.push(FileStatus { index: line[0..1].to_string(), worktree: line[1..2].to_string(), path });
        }
    }
    st
}

pub async fn status(root: &Path) -> AppResult<Status> {
    match git(root, &["status", "--porcelain=v1", "-b", "-uall"], 20).await {
        Ok(t) => Ok(parse_status(&t)),
        Err(AppError::Launch(m)) if m.contains("not a git repository") => Ok(Status::default()),
        Err(e) => Err(e),
    }
}

pub async fn diff(root: &Path, path: &str, staged: bool) -> AppResult<String> {
    if !valid_rel(path) {
        return Err(AppError::Launch("invalid path".into()));
    }
    let mut args = vec!["diff", "--no-color", "--no-ext-diff"];
    if staged {
        args.push("--cached");
    }
    args.extend(["--", path]);
    let d = git(root, &args, 20).await?;
    Ok(d.chars().take(400_000).collect())
}

pub async fn stage(root: &Path, paths: &[String], add: bool) -> AppResult<()> {
    if paths.is_empty() || paths.len() > 2000 || !paths.iter().all(|p| valid_rel(p)) {
        return Err(AppError::Launch("invalid paths".into()));
    }
    let mut args: Vec<&str> = if add { vec!["add", "--"] } else { vec!["restore", "--staged", "--"] };
    args.extend(paths.iter().map(String::as_str));
    git(root, &args, 30).await.map(|_| ())
}

pub async fn commit(root: &Path, message: &str) -> AppResult<String> {
    let m = message.trim();
    if m.is_empty() || m.len() > 10_000 {
        return Err(AppError::Launch("the commit message is empty".into()));
    }
    git(root, &["commit", "-m", m], 60).await
}

pub async fn log(root: &Path, n: u32) -> AppResult<Vec<Commit>> {
    let n = n.clamp(1, 500).to_string();
    let out = git(root, &["log", "-n", &n, "--date=iso-strict", "--pretty=format:%h%x1f%an%x1f%ad%x1f%s"], 20).await?;
    Ok(out
        .lines()
        .filter_map(|l| {
            let p: Vec<&str> = l.split('\u{1f}').collect();
            (p.len() == 4).then(|| Commit { hash: p[0].into(), author: p[1].into(), date: p[2].into(), subject: p[3].into() })
        })
        .collect())
}

pub async fn branches(root: &Path) -> AppResult<Vec<String>> {
    Ok(git(root, &["branch", "--format=%(refname:short)"], 20).await?.lines().map(str::to_string).collect())
}

pub async fn checkout(root: &Path, branch: &str, create: bool) -> AppResult<()> {
    if !valid_branch(branch) {
        return Err(AppError::Launch("invalid branch name".into()));
    }
    let args: Vec<&str> = if create { vec!["switch", "-c", branch] } else { vec!["switch", branch] };
    git(root, &args, 30).await.map(|_| ())
}

pub async fn init(root: &Path) -> AppResult<()> {
    git(root, &["init"], 20).await.map(|_| ())
}

pub async fn sync(root: &Path, push: bool) -> AppResult<String> {
    let args: &[&str] = if push { &["push"] } else { &["pull", "--ff-only"] };
    let out = git(root, args, 120).await?;
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn branch_names_and_paths_are_validated() {
        assert!(valid_branch("feature/login-2"));
        for bad in ["", "-x", "a..b", "a b", "x;rm", "ref@{1}", "end/"] {
            assert!(!valid_branch(bad), "{bad}");
        }
        assert!(valid_rel("src/main.rs"));
        assert!(!valid_rel("../x") && !valid_rel("--output=x") && !valid_rel("C:/x"));
    }

    #[test]
    fn porcelain_status_is_parsed() {
        let s = parse_status("## main...origin/main [ahead 2, behind 1]\n M src/a.rs\nA  b.txt\n?? new.md\nR  old.rs -> new.rs\n");
        assert_eq!(s.branch.as_deref(), Some("main"));
        assert_eq!((s.ahead, s.behind), (2, 1));
        assert_eq!(s.files.len(), 4);
        assert_eq!(s.files[0], FileStatus { path: "src/a.rs".into(), index: " ".into(), worktree: "M".into() });
        assert_eq!(s.files[3].path, "new.rs");
    }

    #[tokio::test]
    async fn real_repository_round_trip() {
        if find_binary(&search_dirs(&[]), "git").is_none() {
            return;
        }
        let d = tempfile::tempdir().unwrap();
        let root = d.path();
        assert!(!status(root).await.unwrap().is_repo);
        init(root).await.unwrap();
        git(root, &["config", "user.email", "t@example.com"], 10).await.unwrap();
        git(root, &["config", "user.name", "T"], 10).await.unwrap();
        std::fs::write(root.join("a.txt"), "hello\n").unwrap();
        let st = status(root).await.unwrap();
        assert_eq!(st.files[0].worktree, "?");
        stage(root, &["a.txt".into()], true).await.unwrap();
        commit(root, "first").await.unwrap();
        assert_eq!(log(root, 5).await.unwrap()[0].subject, "first");
        std::fs::write(root.join("a.txt"), "hello\nworld\n").unwrap();
        assert!(diff(root, "a.txt", false).await.unwrap().contains("+world"));
        checkout(root, "feature/x", true).await.unwrap();
        assert!(branches(root).await.unwrap().contains(&"feature/x".to_string()));
    }
}
