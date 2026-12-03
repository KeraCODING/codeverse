//! File operations for Ghost Code Studio, confined to the workspace folder the user opened.
//!
//! Every path from the frontend is *relative* to the workspace root. `resolve` rejects absolute
//! paths, `..`, drive prefixes and anything that escapes the root after symlinks are resolved,
//! so the editor can never read or write outside the folder the user chose.
use crate::aicenter::error::{AppError, AppResult};
use serde::Serialize;
use std::path::{Component, Path, PathBuf};

pub const MAX_TEXT_BYTES: u64 = 8 * 1024 * 1024;
/// Folders that are never descended into by search (they are still listed in the tree).
pub const HEAVY_DIRS: &[&str] = &["node_modules", ".git", "target", "dist", "build", ".next", "__pycache__", ".venv", "bin", "obj"];

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub name: String,
    pub path: String, // relative, '/' separated
    pub is_dir: bool,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TextFile {
    pub path: String,
    pub content: String,
    pub modified_ms: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    pub path: String,
    pub line: usize,
    pub text: String,
}

fn bad(msg: &str) -> AppError {
    AppError::Launch(msg.to_string())
}

/// Validates and canonicalizes a folder chosen as workspace root.
pub fn open_root(dir: &str) -> AppResult<PathBuf> {
    crate::aicenter::devtools::validate_dir(dir)
}

/// Turns a relative path into an absolute one inside `root`. `must_exist=false` allows a new
/// file or folder whose parent exists.
pub fn resolve(root: &Path, rel: &str, must_exist: bool) -> AppResult<PathBuf> {
    if rel.len() > 1024 || rel.contains('\0') {
        return Err(bad("invalid path"));
    }
    let rel_path = Path::new(rel.trim_start_matches(['/', '\\']));
    for c in rel_path.components() {
        match c {
            Component::Normal(_) | Component::CurDir => {}
            _ => return Err(bad("the path must stay inside the workspace")),
        }
    }
    let joined = root.join(rel_path);
    let check = |p: &Path| -> AppResult<()> {
        let c = p.canonicalize().map_err(|_| AppError::NotFound(rel.to_string()))?;
        let c = strip_verbatim(c);
        if !c.starts_with(root) {
            return Err(bad("the path leaves the workspace (symlink)"));
        }
        Ok(())
    };
    if joined.exists() {
        check(&joined)?;
    } else if must_exist {
        return Err(AppError::NotFound(rel.to_string()));
    } else {
        let parent = joined.parent().ok_or_else(|| bad("invalid path"))?;
        check(parent)?;
        let name = joined.file_name().and_then(|n| n.to_str()).unwrap_or("");
        if !valid_name(name) {
            return Err(bad("invalid file name"));
        }
    }
    Ok(joined)
}

fn strip_verbatim(p: PathBuf) -> PathBuf {
    let s = p.to_string_lossy();
    if let Some(rest) = s.strip_prefix(r"\\?\") {
        if !rest.starts_with("UNC\\") {
            return PathBuf::from(rest);
        }
    }
    p
}

/// File/folder names: no separators, no reserved characters, not "." / "..".
pub fn valid_name(name: &str) -> bool {
    !name.is_empty()
        && name.len() <= 255
        && name != "."
        && name != ".."
        && !name.chars().any(|c| matches!(c, '/' | '\\' | ':' | '*' | '?' | '"' | '<' | '>' | '|' | '\0'))
        && !name.ends_with(' ')
        && !name.ends_with('.')
}

pub fn rel_of(root: &Path, p: &Path) -> String {
    p.strip_prefix(root).unwrap_or(p).to_string_lossy().replace('\\', "/")
}

pub fn list_dir(root: &Path, rel: &str) -> AppResult<Vec<Entry>> {
    let dir = resolve(root, rel, true)?;
    let mut out: Vec<Entry> = std::fs::read_dir(&dir)
        .map_err(|e| bad(&e.to_string()))?
        .filter_map(Result::ok)
        .filter_map(|e| {
            let md = e.metadata().ok()?;
            let name = e.file_name().to_string_lossy().to_string();
            Some(Entry { path: rel_of(root, &e.path()), name, is_dir: md.is_dir(), size: if md.is_dir() { 0 } else { md.len() } })
        })
        .collect();
    out.sort_by(|a, b| b.is_dir.cmp(&a.is_dir).then(a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    Ok(out)
}

fn modified_ms(p: &Path) -> u64 {
    std::fs::metadata(p)
        .and_then(|m| m.modified())
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

pub fn read_text(root: &Path, rel: &str) -> AppResult<TextFile> {
    let p = resolve(root, rel, true)?;
    let md = std::fs::metadata(&p).map_err(|e| bad(&e.to_string()))?;
    if md.is_dir() {
        return Err(bad("that is a folder"));
    }
    if md.len() > MAX_TEXT_BYTES {
        return Err(bad("the file is larger than 8 MB"));
    }
    let bytes = std::fs::read(&p).map_err(|e| bad(&e.to_string()))?;
    if bytes.iter().take(8000).any(|b| *b == 0) {
        return Err(AppError::Conflict("binary file".into()));
    }
    let content = String::from_utf8(bytes).map_err(|_| AppError::Conflict("the file is not UTF-8 text".into()))?;
    Ok(TextFile { path: rel_of(root, &p), content, modified_ms: modified_ms(&p) })
}

/// Writes text. `expected_ms` (the mtime the editor loaded) protects against overwriting a file
/// that changed on disk meanwhile; pass `None` to force.
pub fn write_text(root: &Path, rel: &str, content: &str, expected_ms: Option<u64>) -> AppResult<u64> {
    let p = resolve(root, rel, false)?;
    if p.is_dir() {
        return Err(bad("that is a folder"));
    }
    if let (Some(exp), true) = (expected_ms, p.exists()) {
        let now = modified_ms(&p);
        if exp != 0 && now != exp {
            return Err(AppError::Conflict("the file changed on disk since it was opened".into()));
        }
    }
    // Write to a temporary sibling first, then rename: a crash never leaves half a file.
    let tmp = p.with_file_name(format!(".{}.ghostcoder-tmp", p.file_name().and_then(|n| n.to_str()).unwrap_or("file")));
    std::fs::write(&tmp, content.as_bytes()).map_err(|e| bad(&e.to_string()))?;
    std::fs::rename(&tmp, &p).map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        bad(&e.to_string())
    })?;
    Ok(modified_ms(&p))
}

pub fn create(root: &Path, rel: &str, dir: bool) -> AppResult<()> {
    let p = resolve(root, rel, false)?;
    if p.exists() {
        return Err(AppError::Conflict("already exists".into()));
    }
    if dir {
        std::fs::create_dir(&p)
    } else {
        std::fs::OpenOptions::new().write(true).create_new(true).open(&p).map(|_| ())
    }
    .map_err(|e| bad(&e.to_string()))
}

pub fn rename(root: &Path, from: &str, to: &str) -> AppResult<()> {
    let a = resolve(root, from, true)?;
    let b = resolve(root, to, false)?;
    if b.exists() {
        return Err(AppError::Conflict("a file with that name exists".into()));
    }
    std::fs::rename(a, b).map_err(|e| bad(&e.to_string()))
}

/// Moves a file or folder to the operating system's recycle bin (recoverable).
pub fn trash(root: &Path, rel: &str) -> AppResult<()> {
    let p = resolve(root, rel, true)?;
    if p == root {
        return Err(bad("the workspace folder itself cannot be deleted here"));
    }
    #[cfg(not(any(target_os = "android", target_os = "ios")))]
    return trash::delete(&p).map_err(|e| bad(&e.to_string()));
    // Phones have no recycle bin: the app's own sandboxed project files are deleted (after the UI confirmed).
    #[cfg(any(target_os = "android", target_os = "ios"))]
    return if p.is_dir() { std::fs::remove_dir_all(&p) } else { std::fs::remove_file(&p) }.map_err(|e| bad(&e.to_string()));
}

/// Case-insensitive text search across the workspace (skips heavy folders and large/binary files).
pub fn search(root: &Path, query: &str, limit: usize) -> AppResult<Vec<SearchHit>> {
    let q = query.trim().to_lowercase();
    if q.len() < 2 {
        return Ok(vec![]);
    }
    let mut hits = Vec::new();
    let mut stack = vec![root.to_path_buf()];
    let mut files = 0usize;
    while let Some(dir) = stack.pop() {
        let Ok(rd) = std::fs::read_dir(&dir) else { continue };
        for e in rd.filter_map(Result::ok) {
            let name = e.file_name().to_string_lossy().to_string();
            let Ok(ft) = e.file_type() else { continue };
            if ft.is_symlink() {
                continue;
            }
            if ft.is_dir() {
                if !HEAVY_DIRS.contains(&name.as_str()) {
                    stack.push(e.path());
                }
                continue;
            }
            files += 1;
            if files > 20_000 {
                return Ok(hits);
            }
            let Ok(md) = e.metadata() else { continue };
            if md.len() > 1024 * 1024 {
                continue;
            }
            let Ok(bytes) = std::fs::read(e.path()) else { continue };
            if bytes.iter().take(4000).any(|b| *b == 0) {
                continue;
            }
            let text = String::from_utf8_lossy(&bytes);
            for (i, line) in text.lines().enumerate() {
                if line.to_lowercase().contains(&q) {
                    hits.push(SearchHit { path: rel_of(root, &e.path()), line: i + 1, text: line.trim().chars().take(200).collect() });
                    if hits.len() >= limit {
                        return Ok(hits);
                    }
                }
            }
        }
    }
    Ok(hits)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ws() -> (tempfile::TempDir, PathBuf) {
        let d = tempfile::tempdir().unwrap();
        let root = open_root(&d.path().to_string_lossy()).unwrap();
        (d, root)
    }

    #[test]
    fn paths_cannot_escape_the_workspace() {
        let (_d, root) = ws();
        assert!(resolve(&root, "../etc/passwd", false).is_err());
        assert!(resolve(&root, "/etc/passwd", true).is_err() || resolve(&root, "/etc/passwd", true).unwrap().starts_with(&root));
        assert!(resolve(&root, "a/../../x", false).is_err());
        assert!(resolve(&root, "C:\\Windows", false).is_err() || cfg!(not(windows)));
        assert!(resolve(&root, "ok.txt", false).is_ok());
        assert!(resolve(&root, "bad|name", false).is_err());
    }

    #[cfg(unix)]
    #[test]
    fn symlinks_out_of_the_workspace_are_refused() {
        let (_d, root) = ws();
        std::os::unix::fs::symlink("/etc", root.join("out")).unwrap();
        assert!(list_dir(&root, "out").is_err());
    }

    #[test]
    fn create_write_read_rename_and_search() {
        let (_d, root) = ws();
        create(&root, "src", true).unwrap();
        create(&root, "src/main.rs", false).unwrap();
        let m = write_text(&root, "src/main.rs", "fn main() {\n    println!(\"ghost\");\n}\n", None).unwrap();
        let f = read_text(&root, "src/main.rs").unwrap();
        assert!(f.content.contains("ghost"));
        assert_eq!(f.modified_ms, m);
        assert_eq!(list_dir(&root, "").unwrap()[0].name, "src");
        let hits = search(&root, "GHOST", 10).unwrap();
        assert_eq!((hits.len(), hits[0].line), (1, 2));
        rename(&root, "src/main.rs", "src/app.rs").unwrap();
        assert!(read_text(&root, "src/app.rs").is_ok());
        assert_eq!(create(&root, "src/app.rs", false).unwrap_err().code(), "conflict");
    }

    #[test]
    fn stale_saves_and_binary_files_are_detected() {
        let (_d, root) = ws();
        write_text(&root, "a.txt", "one", None).unwrap();
        assert_eq!(write_text(&root, "a.txt", "two", Some(1)).unwrap_err().code(), "conflict");
        std::fs::write(root.join("b.bin"), [0u8, 1, 2]).unwrap();
        assert_eq!(read_text(&root, "b.bin").unwrap_err().code(), "conflict");
    }
}
