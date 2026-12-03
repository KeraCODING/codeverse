//! Project Factory: detects how a project is built and runs those builds with live logs.
//!
//! Commands come only from the fixed recipes below, picked by the files present in the project
//! (package.json, Cargo.toml, CMakeLists.txt, *.sln, go.mod, ...). The frontend can only ask
//! for a recipe by id; it can never pass a program or arguments. Nothing runs until the user
//! presses Run, and a running build can be cancelled (the whole process tree is stopped).
use crate::aicenter::detection::exec::run_capture;
use crate::aicenter::detection::paths::{find_binary, search_dirs};
use crate::aicenter::error::{AppError, AppResult};
use serde::Serialize;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, SystemTime};

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Recipe {
    pub id: String,
    pub stack: String,  // "node", "tauri", "rust", "dotnet", "cmake", "go", "python", "flutter", "gradle", "maven", "make"
    pub action: String, // "build" | "test" | "install" | "run" | "package"
    pub label: String,
    pub tool: String,   // the program that must be installed
    pub args: Vec<String>,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Detection {
    pub stacks: Vec<String>,
    pub recipes: Vec<Recipe>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolStatus {
    pub tool: String,
    pub installed: bool,
    pub version: Option<String>,
    pub path: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Artifact {
    pub path: String,
    pub size: u64,
}

fn r(stack: &str, action: &str, label: &str, tool: &str, args: &[&str], note: Option<&str>) -> Recipe {
    let id = format!("{stack}:{action}:{}", args.join(" "));
    Recipe { id, stack: stack.into(), action: action.into(), label: label.into(), tool: tool.into(), args: args.iter().map(|s| s.to_string()).collect(), note: note.map(str::to_string) }
}

fn node_pm(root: &Path) -> &'static str {
    if root.join("pnpm-lock.yaml").exists() {
        "pnpm"
    } else if root.join("yarn.lock").exists() {
        "yarn"
    } else if root.join("bun.lockb").exists() || root.join("bun.lock").exists() {
        "bun"
    } else {
        "npm"
    }
}

fn has_ext(root: &Path, ext: &str) -> bool {
    std::fs::read_dir(root)
        .map(|rd| rd.filter_map(Result::ok).any(|e| e.path().extension().is_some_and(|x| x.eq_ignore_ascii_case(ext))))
        .unwrap_or(false)
}

/// Looks at the project's top-level files and returns the recipes that apply.
pub fn detect(root: &Path) -> Detection {
    let mut stacks = Vec::new();
    let mut rs = Vec::new();
    if let Ok(pkg) = std::fs::read_to_string(root.join("package.json")) {
        let v: serde_json::Value = serde_json::from_str(&pkg).unwrap_or_default();
        let scripts = v.get("scripts").and_then(|s| s.as_object()).cloned().unwrap_or_default();
        let pm = node_pm(root);
        stacks.push("node".to_string());
        rs.push(r("node", "install", &format!("{pm} install"), pm, &["install"], None));
        let tauri = root.join("src-tauri").join("tauri.conf.json").exists();
        if tauri {
            stacks.push("tauri".into());
        }
        // Only scripts with these well-known names are offered; their content is shown to the user.
        for (name, action) in [("dev", "run"), ("start", "run"), ("build", "build"), ("test", "test"), ("lint", "test"), ("tauri", "package")] {
            if let Some(cmd) = scripts.get(name).and_then(|c| c.as_str()) {
                let note = Some(format!("{name}: {cmd}"));
                if name == "tauri" {
                    let mut rec = r("tauri", "package", "Tauri installer", pm, &["run", "tauri", "build"], None);
                    rec.note = note;
                    rs.push(rec);
                } else {
                    let mut rec = r("node", action, &format!("{pm} run {name}"), pm, &["run", name], None);
                    rec.note = note;
                    rs.push(rec);
                }
            }
        }
        if v.get("devDependencies").and_then(|d| d.get("electron-builder")).is_some() {
            stacks.push("electron".into());
            rs.push(r("electron", "package", "Electron installer", "npx", &["electron-builder"], None));
        }
    }
    if root.join("Cargo.toml").exists() {
        stacks.push("rust".into());
        rs.push(r("rust", "build", "cargo build --release", "cargo", &["build", "--release"], None));
        rs.push(r("rust", "test", "cargo test", "cargo", &["test"], None));
        rs.push(r("rust", "run", "cargo run", "cargo", &["run"], None));
    }
    if root.join("CMakeLists.txt").exists() {
        stacks.push("cmake".into());
        rs.push(r("cmake", "build", "cmake configure", "cmake", &["-S", ".", "-B", "build"], Some("run this once, then cmake build")));
        rs.push(r("cmake", "build", "cmake build (Release)", "cmake", &["--build", "build", "--config", "Release"], None));
        rs.push(r("cmake", "test", "ctest", "ctest", &["--test-dir", "build"], None));
    }
    if has_ext(root, "sln") || has_ext(root, "slnx") || has_ext(root, "csproj") || has_ext(root, "fsproj") {
        stacks.push("dotnet".into());
        rs.push(r("dotnet", "build", "dotnet build -c Release", "dotnet", &["build", "-c", "Release"], None));
        rs.push(r("dotnet", "test", "dotnet test", "dotnet", &["test"], None));
        rs.push(r("dotnet", "package", "dotnet publish (Release)", "dotnet", &["publish", "-c", "Release"], None));
        rs.push(r("dotnet", "run", "dotnet run", "dotnet", &["run"], None));
    }
    if root.join("go.mod").exists() {
        stacks.push("go".into());
        rs.push(r("go", "build", "go build ./...", "go", &["build", "./..."], None));
        rs.push(r("go", "test", "go test ./...", "go", &["test", "./..."], None));
    }
    if root.join("pyproject.toml").exists() || root.join("requirements.txt").exists() || root.join("setup.py").exists() {
        stacks.push("python".into());
        let py = if cfg!(windows) { "python" } else { "python3" };
        if root.join("requirements.txt").exists() {
            rs.push(r("python", "install", "pip install -r requirements.txt", py, &["-m", "pip", "install", "-r", "requirements.txt"], None));
        }
        rs.push(r("python", "test", "pytest", py, &["-m", "pytest"], None));
        if root.join("pyproject.toml").exists() {
            rs.push(r("python", "package", "python -m build", py, &["-m", "build"], Some("needs: pip install build")));
        }
    }
    if root.join("pubspec.yaml").exists() {
        stacks.push("flutter".into());
        rs.push(r("flutter", "test", "flutter test", "flutter", &["test"], None));
        rs.push(r("flutter", "package", "flutter build apk", "flutter", &["build", "apk"], Some("needs the Android SDK")));
        if cfg!(windows) {
            rs.push(r("flutter", "package", "flutter build windows", "flutter", &["build", "windows"], None));
        }
    }
    let gradlew = if cfg!(windows) { "gradlew.bat" } else { "gradlew" };
    if root.join(gradlew).exists() {
        stacks.push("gradle".into());
        let android = root.join("app").join("src").join("main").join("AndroidManifest.xml").exists();
        rs.push(r("gradle", "build", "gradle build", gradlew, &["build"], None));
        if android {
            rs.push(r("gradle", "package", "Android APK (debug)", gradlew, &["assembleDebug"], Some("needs the Android SDK")));
        }
    }
    if root.join("pom.xml").exists() {
        stacks.push("maven".into());
        rs.push(r("maven", "package", "mvn package", "mvn", &["package"], None));
        rs.push(r("maven", "test", "mvn test", "mvn", &["test"], None));
    }
    if root.join("Makefile").exists() {
        stacks.push("make".into());
        rs.push(r("make", "build", "make", "make", &[], None));
    }
    Detection { stacks, recipes: rs }
}

/// Finds the program for a tool name: the project's own wrapper first (gradlew), then PATH.
pub fn resolve_tool(root: &Path, tool: &str) -> Option<PathBuf> {
    if tool.starts_with("gradlew") {
        let p = root.join(tool);
        return p.is_file().then_some(p);
    }
    find_binary(&search_dirs(&[]), tool)
}

/// Checks which tools are installed and reads their versions (offline, with timeouts).
pub async fn toolchain(root: &Path, tools: &[String]) -> Vec<ToolStatus> {
    let mut out = Vec::new();
    for t in tools {
        let path = resolve_tool(root, t);
        let mut version = None;
        if let Some(p) = &path {
            let arg = if t == "go" { "version" } else { "--version" };
            if let Ok(c) = run_capture(p, &[arg], Duration::from_secs(15)).await {
                let text = if c.stdout.is_empty() { c.stderr } else { c.stdout };
                version = String::from_utf8_lossy(&text).lines().next().map(|l| l.trim().chars().take(80).collect());
            }
        }
        out.push(ToolStatus { tool: t.clone(), installed: path.is_some(), version, path: path.map(|p| p.to_string_lossy().into()) });
    }
    out
}

pub struct Running {
    pub child: std::process::Child,
}

/// Starts a recipe in `root`. Output lines go to `on_line(stream, line)`; the returned child is
/// kept by the caller so it can be cancelled.
pub fn spawn(root: &Path, recipe: &Recipe, on_line: impl Fn(&'static str, String) + Send + Sync + Clone + 'static) -> AppResult<Running> {
    let exe = resolve_tool(root, &recipe.tool).ok_or_else(|| AppError::NotFound(format!("{} is not installed or not on PATH", recipe.tool)))?;
    let mut cmd = Command::new(&exe);
    cmd.args(&recipe.args).current_dir(root).stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::piped());
    cmd.env("FORCE_COLOR", "0").env("CARGO_TERM_COLOR", "never").env("NO_COLOR", "1");
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    #[cfg(unix)]
    {
        use std::os::unix::process::CommandExt;
        cmd.process_group(0); // own group, so cancel stops every child process too
    }
    let mut child = cmd.spawn().map_err(|e| AppError::Launch(format!("{}: {e}", exe.display())))?;
    for (stream, pipe) in [("out", child.stdout.take().map(|p| Box::new(p) as Box<dyn std::io::Read + Send>)), ("err", child.stderr.take().map(|p| Box::new(p) as Box<dyn std::io::Read + Send>))] {
        if let Some(pipe) = pipe {
            let cb = on_line.clone();
            std::thread::spawn(move || {
                for line in BufReader::new(pipe).split(b'\n').map_while(Result::ok) {
                    cb(stream, String::from_utf8_lossy(&line).trim_end_matches('\r').to_string());
                }
            });
        }
    }
    Ok(Running { child })
}

/// Stops a running build and every process it started.
pub fn kill_tree(child: &mut std::process::Child) {
    let pid = child.id();
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        let _ = Command::new("taskkill").args(["/T", "/F", "/PID", &pid.to_string()]).creation_flags(0x0800_0000).status();
    }
    #[cfg(unix)]
    {
        let _ = Command::new("kill").args(["-TERM", &format!("-{pid}")]).status();
    }
    let _ = child.kill();
}

/// Installers and executables produced since `since`, in the usual output folders.
pub fn artifacts(root: &Path, since: SystemTime) -> Vec<Artifact> {
    const EXTS: &[&str] = &["exe", "msi", "msix", "apk", "aab", "appimage", "deb", "rpm", "dmg", "jar", "whl", "nupkg", "zip"];
    let dirs = ["target/release", "target/release/bundle", "src-tauri/target/release/bundle", "dist", "build", "out", "release", "bin/Release", "app/build/outputs/apk", "build/app/outputs/flutter-apk", "build/windows", "target"];
    let mut out = Vec::new();
    let mut stack: Vec<(PathBuf, u8)> = dirs.iter().map(|d| (root.join(d), 0)).filter(|(p, _)| p.is_dir()).collect();
    let mut seen = std::collections::HashSet::new();
    while let Some((dir, depth)) = stack.pop() {
        let Ok(rd) = std::fs::read_dir(&dir) else { continue };
        for e in rd.filter_map(Result::ok) {
            let p = e.path();
            let Ok(md) = e.metadata() else { continue };
            if md.is_dir() {
                let name = e.file_name().to_string_lossy().to_lowercase();
                if depth < 4 && !["deps", "incremental", "build", ".fingerprint", "node_modules"].contains(&name.as_str()) {
                    stack.push((p, depth + 1));
                }
                continue;
            }
            let ext = p.extension().map(|x| x.to_string_lossy().to_lowercase()).unwrap_or_default();
            let fresh = md.modified().map(|m| m >= since).unwrap_or(false);
            if fresh && EXTS.contains(&ext.as_str()) && seen.insert(p.clone()) {
                out.push(Artifact { path: crate::studio::fsops::rel_of(root, &p), size: md.len() });
            }
        }
    }
    out.sort_by(|a, b| a.path.cmp(&b.path));
    out.truncate(50);
    out
}

/// Turns compiler output into short, clickable problems: (file, line, message).
pub fn parse_problem(line: &str) -> Option<(String, u32, String)> {
    // rustc:  --> src/main.rs:12:5
    if let Some(rest) = line.trim_start().strip_prefix("--> ") {
        let mut parts = rest.rsplitn(3, ':');
        let _col = parts.next()?;
        let ln = parts.next()?.parse().ok()?;
        return Some((parts.next()?.to_string(), ln, String::new()));
    }
    // tsc / gcc / msvc-ish:  file(12,5): error TS2304: ...   or   file:12:5: error: ...
    let l = line.trim();
    if let Some(i) = l.find("): ") {
        let (head, msg) = l.split_at(i);
        if let Some(open) = head.rfind('(') {
            let ln = head[open + 1..].split(',').next()?.parse().ok()?;
            return Some((head[..open].to_string(), ln, msg[3..].to_string()));
        }
    }
    let lower = l.to_lowercase();
    if lower.contains("error") || lower.contains("warning") {
        let mut parts = l.splitn(4, ':');
        let file = parts.next()?;
        let ln: u32 = parts.next()?.trim().parse().ok()?;
        if file.contains('.') && !file.contains(' ') {
            let rest: Vec<&str> = parts.collect();
            return Some((file.to_string(), ln, rest.last().map(|s| s.trim().to_string()).unwrap_or_default()));
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_stacks_and_only_known_scripts() {
        let d = tempfile::tempdir().unwrap();
        std::fs::write(d.path().join("package.json"), r#"{"scripts":{"build":"vite build","test":"vitest","evil":"rm -rf /"}}"#).unwrap();
        std::fs::write(d.path().join("Cargo.toml"), "[package]").unwrap();
        std::fs::write(d.path().join("pnpm-lock.yaml"), "").unwrap();
        let det = detect(d.path());
        assert!(det.stacks.contains(&"node".into()) && det.stacks.contains(&"rust".into()));
        assert!(det.recipes.iter().any(|r| r.tool == "pnpm" && r.args == ["run", "build"]));
        assert!(!det.recipes.iter().any(|r| r.args.iter().any(|a| a == "evil")));
        assert!(det.recipes.iter().any(|r| r.id == "rust:build:build --release"));
    }

    #[test]
    fn problems_are_parsed() {
        assert_eq!(parse_problem("  --> src/main.rs:12:5").unwrap().0, "src/main.rs");
        let p = parse_problem("src/app.ts(7,3): error TS2304: Cannot find name 'x'.").unwrap();
        assert_eq!((p.0.as_str(), p.1), ("src/app.ts", 7));
        assert_eq!(parse_problem("main.c:4:10: error: expected ';'").unwrap().1, 4);
        assert!(parse_problem("Compiling serde v1").is_none());
    }

    #[cfg(unix)]
    #[test]
    fn runs_a_recipe_streams_output_and_cancels() {
        use std::sync::{Arc, Mutex};
        let d = tempfile::tempdir().unwrap();
        std::fs::write(d.path().join("Makefile"), "all:\n\t@echo built-ok\n").unwrap();
        let rec = detect(d.path()).recipes.into_iter().find(|r| r.stack == "make").unwrap();
        let lines = Arc::new(Mutex::new(Vec::new()));
        let l2 = lines.clone();
        let mut run = spawn(d.path(), &rec, move |_, l| l2.lock().unwrap().push(l)).unwrap();
        assert!(run.child.wait().unwrap().success());
        std::thread::sleep(Duration::from_millis(100));
        assert!(lines.lock().unwrap().iter().any(|l| l == "built-ok"));
        std::fs::write(d.path().join("Makefile"), "all:\n\t@sleep 30\n").unwrap();
        let mut run = spawn(d.path(), &rec, |_, _| {}).unwrap();
        kill_tree(&mut run.child);
        assert!(!run.child.wait().unwrap().success());
    }

    #[test]
    fn fresh_artifacts_are_found() {
        let d = tempfile::tempdir().unwrap();
        let since = SystemTime::now() - Duration::from_secs(5);
        std::fs::create_dir_all(d.path().join("dist")).unwrap();
        std::fs::write(d.path().join("dist/App-setup.exe"), b"MZ").unwrap();
        std::fs::write(d.path().join("dist/readme.txt"), b"x").unwrap();
        let a = artifacts(d.path(), since);
        assert_eq!(a.len(), 1);
        assert_eq!(a[0].path, "dist/App-setup.exe");
    }
}
