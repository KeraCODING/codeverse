//! Developer Tools center: finds installed developer applications and opens them.
//!
//! Security model:
//! * Only tools from a fixed allowlist are detected; each is identified by an id from the
//!   latest detection, never by a path or command line sent from the frontend.
//! * The frontend may pass a working directory or a solution file. Both are validated here
//!   (absolute, existing, canonical; files must have an allowed extension).
//! * Nothing is typed or run inside an opened shell: GhostCoder only opens the window.
//! * Nothing is elevated: every program starts with the user's own rights.
use super::detection::exec::run_capture;
use super::detection::paths::{find_binary, search_dirs};
use super::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::time::Duration;

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DevTool {
    /// Stable id: "vscode", "pwsh", "powershell", "cmd", "wt", "terminal", "vs:<instanceId>", "wsl:<distro>".
    pub id: String,
    /// "ide" | "editor" | "shell" | "terminal" | "wsl"
    pub kind: String,
    pub name: String,
    pub version: Option<String>,
    pub path: Option<String>,
    pub installed: bool,
    /// Accepts a working directory (shells, terminals, WSL, editors).
    pub opens_dir: bool,
    /// File extensions it can open (e.g. Visual Studio solutions).
    pub opens_files: Vec<String>,
    pub distro: Option<String>,
}

impl DevTool {
    fn new(id: &str, kind: &str, name: &str) -> Self {
        Self {
            id: id.into(),
            kind: kind.into(),
            name: name.into(),
            version: None,
            path: None,
            installed: false,
            opens_dir: false,
            opens_files: vec![],
            distro: None,
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LaunchRequest {
    pub id: String,
    pub cwd: Option<String>,
    pub file: Option<String>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Plan {
    pub program: PathBuf,
    pub args: Vec<String>,
    pub cwd: Option<PathBuf>,
    /// Windows: give console programs their own window.
    pub new_console: bool,
}

pub const VS_FILE_EXTS: &[&str] = &["sln", "slnx", "csproj", "vbproj", "fsproj", "vcxproj"];

// ---------------------------------------------------------------- validation

/// Strip the `\\?\` prefix Windows' canonicalize adds; apps do not accept it.
fn plain(p: PathBuf) -> PathBuf {
    let s = p.to_string_lossy();
    if let Some(rest) = s.strip_prefix(r"\\?\UNC\") {
        return PathBuf::from(format!(r"\\{rest}"));
    }
    if let Some(rest) = s.strip_prefix(r"\\?\") {
        return PathBuf::from(rest);
    }
    p
}

fn check_text(s: &str) -> AppResult<()> {
    if s.is_empty() || s.len() > 1024 || s.contains('\0') || s.contains('\n') || s.contains('\r') {
        return Err(AppError::Launch("invalid path".into()));
    }
    Ok(())
}

/// An existing, absolute directory, returned in canonical form.
pub fn validate_dir(s: &str) -> AppResult<PathBuf> {
    check_text(s)?;
    let p = Path::new(s);
    if !p.is_absolute() {
        return Err(AppError::Launch("the folder must be an absolute path".into()));
    }
    let c = p
        .canonicalize()
        .map_err(|_| AppError::NotFound(format!("folder {s}")))?;
    if !c.is_dir() {
        return Err(AppError::Launch(format!("{s} is not a folder")));
    }
    Ok(plain(c))
}

/// An existing, absolute file whose extension is in `exts`.
pub fn validate_file(s: &str, exts: &[String]) -> AppResult<PathBuf> {
    check_text(s)?;
    let p = Path::new(s);
    if !p.is_absolute() {
        return Err(AppError::Launch("the file must be an absolute path".into()));
    }
    let c = p
        .canonicalize()
        .map_err(|_| AppError::NotFound(format!("file {s}")))?;
    let ext = c
        .extension()
        .map(|e| e.to_string_lossy().to_lowercase())
        .unwrap_or_default();
    if !c.is_file() || !exts.contains(&ext) {
        return Err(AppError::Launch("this tool cannot open that file type".into()));
    }
    Ok(plain(c))
}

// ---------------------------------------------------------------- parsing

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct VsInstance {
    instance_id: String,
    display_name: Option<String>,
    product_path: Option<String>,
    installation_version: Option<String>,
    catalog: Option<VsCatalog>,
    is_launchable: Option<bool>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct VsCatalog {
    product_display_version: Option<String>,
}

/// Parses `vswhere -format json` output into tools (only instances whose devenv.exe exists
/// when `check_exists` is true).
pub fn parse_vswhere(json: &str, check_exists: bool) -> Vec<DevTool> {
    let list: Vec<VsInstance> = serde_json::from_str(json).unwrap_or_default();
    list.into_iter()
        .filter(|v| v.instance_id.chars().all(|c| c.is_ascii_alphanumeric()) && !v.instance_id.is_empty())
        .filter_map(|v| {
            let path = v.product_path?;
            let ok = !check_exists || Path::new(&path).is_file();
            let mut t = DevTool::new(
                &format!("vs:{}", v.instance_id),
                "ide",
                v.display_name.as_deref().unwrap_or("Visual Studio"),
            );
            t.version = v
                .catalog
                .and_then(|c| c.product_display_version)
                .or(v.installation_version);
            t.path = Some(path);
            t.installed = ok && v.is_launchable.unwrap_or(true);
            t.opens_dir = true;
            t.opens_files = VS_FILE_EXTS.iter().map(|s| s.to_string()).collect();
            Some(t)
        })
        .collect()
}

/// VS Code reports its version in resources/app/package.json next to Code.exe.
pub fn vscode_version(code_exe: &Path) -> Option<String> {
    let pkg = code_exe.parent()?.join("resources").join("app").join("package.json");
    let v: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(pkg).ok()?).ok()?;
    v.get("version")?.as_str().map(str::to_string)
}

pub fn is_kali(distro: &str) -> bool {
    distro.to_lowercase().starts_with("kali")
}

// ---------------------------------------------------------------- detection

fn env_path(var: &str) -> Option<PathBuf> {
    std::env::var_os(var).map(PathBuf::from)
}

fn first_file(cands: impl IntoIterator<Item = Option<PathBuf>>) -> Option<PathBuf> {
    cands.into_iter().flatten().find(|p| p.is_file())
}

pub async fn detect() -> Vec<DevTool> {
    if cfg!(windows) {
        detect_windows().await
    } else {
        detect_unix()
    }
}

async fn detect_windows() -> Vec<DevTool> {
    let dirs = search_dirs(&[]);
    let mut out = Vec::new();

    // Visual Studio (via the official vswhere tool).
    let vswhere = env_path("ProgramFiles(x86)")
        .map(|p| p.join("Microsoft Visual Studio").join("Installer").join("vswhere.exe"))
        .filter(|p| p.is_file());
    let mut vs = match &vswhere {
        Some(w) => match run_capture(w, &["-all", "-prerelease", "-products", "*", "-format", "json", "-utf8"], Duration::from_secs(15)).await {
            Ok(c) if c.success => parse_vswhere(&String::from_utf8_lossy(&c.stdout), true),
            _ => vec![],
        },
        None => vec![],
    };
    if vs.is_empty() {
        vs.push(DevTool::new("vs:missing", "ide", "Visual Studio"));
    }
    out.extend(vs);

    // Visual Studio Code: Code.exe (never code.cmd, which needs a shell).
    let mut code = DevTool::new("vscode", "editor", "Visual Studio Code");
    code.opens_dir = true;
    let from_cli = find_binary(&dirs, "code")
        .and_then(|cli| cli.parent().and_then(Path::parent).map(|d| d.join("Code.exe")));
    if let Some(exe) = first_file([
        from_cli,
        env_path("LOCALAPPDATA").map(|p| p.join("Programs").join("Microsoft VS Code").join("Code.exe")),
        env_path("ProgramFiles").map(|p| p.join("Microsoft VS Code").join("Code.exe")),
    ]) {
        code.version = vscode_version(&exe);
        code.path = Some(exe.to_string_lossy().into());
        code.installed = true;
    }
    out.push(code);

    // PowerShell 7 (pwsh) and Windows PowerShell 5.1.
    let mut pwsh = DevTool::new("pwsh", "shell", "PowerShell 7");
    pwsh.opens_dir = true;
    if let Some(exe) = first_file([
        find_binary(&dirs, "pwsh"),
        env_path("ProgramFiles").map(|p| p.join("PowerShell").join("7").join("pwsh.exe")),
    ]) {
        if let Ok(c) = run_capture(&exe, &["-NoLogo", "-NoProfile", "-Command", "$PSVersionTable.PSVersion.ToString()"], Duration::from_secs(10)).await {
            let v = String::from_utf8_lossy(&c.stdout).trim().to_string();
            if c.success && !v.is_empty() && v.len() < 40 {
                pwsh.version = Some(v);
            }
        }
        pwsh.path = Some(exe.to_string_lossy().into());
        pwsh.installed = true;
    }
    out.push(pwsh);

    let system32 = env_path("SystemRoot").map(|r| r.join("System32"));
    let mut ps = DevTool::new("powershell", "shell", "Windows PowerShell");
    ps.opens_dir = true;
    if let Some(exe) = first_file([system32.as_ref().map(|s| s.join("WindowsPowerShell").join("v1.0").join("powershell.exe"))]) {
        ps.version = Some("5.1".into());
        ps.path = Some(exe.to_string_lossy().into());
        ps.installed = true;
    }
    out.push(ps);

    let mut cmd = DevTool::new("cmd", "shell", "Command Prompt");
    cmd.opens_dir = true;
    if let Some(exe) = first_file([env_path("ComSpec"), system32.as_ref().map(|s| s.join("cmd.exe"))]) {
        cmd.path = Some(exe.to_string_lossy().into());
        cmd.installed = true;
    }
    out.push(cmd);

    // Windows Terminal: the App Execution Alias in WindowsApps.
    let mut wt = DevTool::new("wt", "terminal", "Windows Terminal");
    wt.opens_dir = true;
    if let Some(exe) = first_file([
        find_binary(&dirs, "wt"),
        env_path("LOCALAPPDATA").map(|p| p.join("Microsoft").join("WindowsApps").join("wt.exe")),
    ]) {
        wt.path = Some(exe.to_string_lossy().into());
        wt.installed = true;
    }
    out.push(wt);

    // WSL distributions (no distro is assumed; Kali is shown as missing when not registered).
    let wsl = system32.as_ref().map(|s| s.join("wsl.exe")).filter(|p| p.is_file());
    let mut distros: Vec<String> = vec![];
    if let Some(w) = &wsl {
        if let Ok(c) = run_capture(w, &["-l", "-q"], Duration::from_secs(20)).await {
            if c.success {
                distros = super::detection::wsl::parse_distro_list(&c.stdout);
            }
        }
    }
    for d in &distros {
        let mut t = DevTool::new(&format!("wsl:{d}"), "wsl", if is_kali(d) { "Kali Linux" } else { d });
        t.distro = Some(d.clone());
        t.path = wsl.as_ref().map(|w| w.to_string_lossy().into());
        t.installed = true;
        t.opens_dir = true;
        out.push(t);
    }
    if !distros.iter().any(|d| is_kali(d)) {
        let mut k = DevTool::new("wsl:kali-missing", "wsl", "Kali Linux");
        k.distro = Some("kali-linux".into());
        out.push(k);
    }
    out
}

fn detect_unix() -> Vec<DevTool> {
    let dirs = search_dirs(&[]);
    let mut out = Vec::new();
    let mut code = DevTool::new("vscode", "editor", "Visual Studio Code");
    code.opens_dir = true;
    if let Some(exe) = find_binary(&dirs, "code") {
        code.path = Some(exe.to_string_lossy().into());
        code.installed = true;
    }
    out.push(code);
    let mut term = DevTool::new("terminal", "terminal", "Terminal");
    term.opens_dir = true;
    if let Some((t, _)) = super::launch::discover_env("").linux_terminal {
        term.name = t.clone();
        term.path = find_binary(&dirs, &t).map(|p| p.to_string_lossy().into());
        term.installed = term.path.is_some();
    }
    out.push(term);
    out
}

// ---------------------------------------------------------------- launch planning

/// Builds the exact program + argv. Pure: no I/O besides what the caller validated already.
pub fn plan(
    tool: &DevTool,
    cwd: Option<&Path>,
    file: Option<&Path>,
    wt: Option<&Path>,
    windows: bool,
) -> AppResult<Plan> {
    if !tool.installed {
        return Err(AppError::NotFound(format!("{} is not installed", tool.name)));
    }
    let exe = PathBuf::from(tool.path.as_deref().ok_or_else(|| AppError::Launch("no executable".into()))?);
    let dir_s = cwd.map(|d| d.to_string_lossy().to_string());
    // Windows Terminal parses ';' as a command separator: never hand it such a folder.
    let wt = wt.filter(|_| dir_s.as_deref().is_none_or(|d| !d.contains(';')));
    let in_wt = |inner: Vec<String>| -> Plan {
        let mut args = vec![];
        if let Some(d) = &dir_s {
            args.push("-d".into());
            args.push(d.clone());
        }
        args.extend(inner);
        Plan { program: wt.unwrap().to_path_buf(), args, cwd: cwd.map(Path::to_path_buf), new_console: false }
    };
    let p = match tool.kind.as_str() {
        "ide" | "editor" => {
            let target = file.or(cwd).map(|p| p.to_string_lossy().to_string());
            Plan { program: exe, args: target.into_iter().collect(), cwd: None, new_console: false }
        }
        "shell" if windows && wt.is_some() => in_wt(vec![exe.to_string_lossy().into()]),
        "shell" => Plan { program: exe, args: vec![], cwd: cwd.map(Path::to_path_buf), new_console: true },
        "terminal" if windows => Plan {
            program: exe,
            args: dir_s.map(|d| vec!["-d".into(), d]).unwrap_or_default(),
            cwd: None,
            new_console: false,
        },
        "terminal" => Plan { program: exe, args: vec![], cwd: cwd.map(Path::to_path_buf), new_console: false },
        "wsl" => {
            let distro = tool.distro.clone().ok_or_else(|| AppError::Launch("no distribution".into()))?;
            // `--cd` takes a Windows path and translates it; "~" opens the Linux home.
            let inner = vec![
                exe.to_string_lossy().to_string(),
                "-d".into(),
                distro,
                "--cd".into(),
                dir_s.clone().unwrap_or_else(|| "~".into()),
            ];
            if windows && wt.is_some() {
                in_wt(inner)
            } else {
                Plan { program: PathBuf::from(&inner[0]), args: inner[1..].to_vec(), cwd: None, new_console: true }
            }
        }
        other => return Err(AppError::Launch(format!("unsupported tool kind {other}"))),
    };
    Ok(p)
}

/// Starts the program and reaps it in the background. Returns the PID.
pub fn spawn(plan: &Plan) -> AppResult<u32> {
    let mut cmd = std::process::Command::new(&plan.program);
    cmd.args(&plan.args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    if let Some(d) = &plan.cwd {
        cmd.current_dir(d);
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NEW_CONSOLE: u32 = 0x0000_0010;
        if plan.new_console {
            cmd.creation_flags(CREATE_NEW_CONSOLE);
        }
    }
    let mut child = cmd
        .spawn()
        .map_err(|e| AppError::Launch(format!("{}: {e}", plan.program.display())))?;
    let pid = child.id();
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(pid)
}

/// Validates the request against the latest detection and launches the tool.
pub fn launch(tools: &[DevTool], req: &LaunchRequest) -> AppResult<u32> {
    let tool = tools
        .iter()
        .find(|t| t.id == req.id)
        .ok_or_else(|| AppError::NotFound(format!("tool {}; refresh the list", req.id)))?;
    let cwd = match req.cwd.as_deref().filter(|s| !s.trim().is_empty()) {
        Some(s) if tool.opens_dir => Some(validate_dir(s)?),
        Some(_) => return Err(AppError::Launch(format!("{} does not open folders", tool.name))),
        None => None,
    };
    let file = match req.file.as_deref().filter(|s| !s.trim().is_empty()) {
        Some(s) => Some(validate_file(s, &tool.opens_files)?),
        None => None,
    };
    let wt = tools
        .iter()
        .find(|t| t.id == "wt" && t.installed)
        .and_then(|t| t.path.as_deref())
        .map(PathBuf::from);
    let p = plan(tool, cwd.as_deref(), file.as_deref(), wt.as_deref(), cfg!(windows))?;
    spawn(&p)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tool(kind: &str, path: &str) -> DevTool {
        let mut t = DevTool::new("x", kind, "X");
        t.path = Some(path.into());
        t.installed = true;
        t.opens_dir = true;
        t
    }

    #[test]
    fn vswhere_json_is_parsed() {
        let json = r#"[{"instanceId":"a1b2c3","displayName":"Visual Studio Community 2022","productPath":"C:\\VS\\devenv.exe","installationVersion":"17.12.35527.113","catalog":{"productDisplayVersion":"17.12.3"},"isLaunchable":true},
                       {"instanceId":"bad id;rm","productPath":"x"}]"#;
        let v = parse_vswhere(json, false);
        assert_eq!(v.len(), 1);
        assert_eq!(v[0].id, "vs:a1b2c3");
        assert_eq!(v[0].version.as_deref(), Some("17.12.3"));
        assert!(v[0].installed);
        assert!(v[0].opens_files.contains(&"sln".to_string()));
        assert!(parse_vswhere("not json", false).is_empty());
    }

    #[test]
    fn kali_is_recognised_by_name_only() {
        assert!(is_kali("kali-linux"));
        assert!(is_kali("Kali-Linux"));
        assert!(!is_kali("Ubuntu"));
    }

    #[test]
    fn directories_are_validated() {
        let d = tempfile::tempdir().unwrap();
        assert!(validate_dir(&d.path().to_string_lossy()).is_ok());
        assert!(validate_dir("relative/dir").is_err());
        assert!(validate_dir("/definitely/not/here").is_err());
        assert!(validate_dir("/tmp\nrm").is_err());
        let f = d.path().join("a.txt");
        std::fs::write(&f, "x").unwrap();
        assert!(validate_dir(&f.to_string_lossy()).is_err());
    }

    #[test]
    fn files_need_an_allowed_extension() {
        let d = tempfile::tempdir().unwrap();
        let sln = d.path().join("App.sln");
        let txt = d.path().join("notes.txt");
        std::fs::write(&sln, "x").unwrap();
        std::fs::write(&txt, "x").unwrap();
        let exts: Vec<String> = VS_FILE_EXTS.iter().map(|s| s.to_string()).collect();
        assert!(validate_file(&sln.to_string_lossy(), &exts).is_ok());
        assert!(validate_file(&txt.to_string_lossy(), &exts).is_err());
        assert!(validate_file(&sln.to_string_lossy(), &[]).is_err());
    }

    #[test]
    fn shells_open_in_windows_terminal_or_their_own_console() {
        let ps = tool("shell", r"C:\pwsh.exe");
        let dir = Path::new(r"C:\Projects\app");
        let p = plan(&ps, Some(dir), None, Some(Path::new(r"C:\wt.exe")), true).unwrap();
        assert_eq!(p.program, PathBuf::from(r"C:\wt.exe"));
        assert_eq!(p.args, vec!["-d", r"C:\Projects\app", r"C:\pwsh.exe"]);
        let p = plan(&ps, Some(dir), None, None, true).unwrap();
        assert_eq!(p.program, PathBuf::from(r"C:\pwsh.exe"));
        assert!(p.new_console && p.args.is_empty() && p.cwd.as_deref() == Some(dir));
        // ';' would be a command separator for wt: fall back to a plain console.
        let p = plan(&ps, Some(Path::new(r"C:\a;b")), None, Some(Path::new(r"C:\wt.exe")), true).unwrap();
        assert_eq!(p.program, PathBuf::from(r"C:\pwsh.exe"));
    }

    #[test]
    fn wsl_opens_the_distro_in_the_folder_without_running_commands() {
        let mut k = tool("wsl", r"C:\Windows\System32\wsl.exe");
        k.distro = Some("kali-linux".into());
        let p = plan(&k, Some(Path::new(r"C:\Projects")), None, None, true).unwrap();
        assert_eq!(p.args, vec!["-d", "kali-linux", "--cd", r"C:\Projects"]);
        let p = plan(&k, None, None, None, true).unwrap();
        assert_eq!(p.args.last().map(String::as_str), Some("~"));
    }

    #[test]
    fn editors_get_the_file_or_folder_as_their_only_argument() {
        let vs = tool("ide", r"C:\VS\devenv.exe");
        let p = plan(&vs, Some(Path::new(r"C:\p")), Some(Path::new(r"C:\p\App.sln")), None, true).unwrap();
        assert_eq!(p.args, vec![r"C:\p\App.sln"]);
    }

    #[test]
    fn missing_tools_and_unknown_ids_are_refused() {
        let mut t = tool("shell", "/bin/sh");
        t.installed = false;
        assert_eq!(plan(&t, None, None, None, false).unwrap_err().code(), "notFound");
        let req = LaunchRequest { id: "nope".into(), cwd: None, file: None };
        assert_eq!(launch(&[], &req).unwrap_err().code(), "notFound");
    }

    #[test]
    fn folders_are_refused_for_tools_that_cannot_open_them() {
        let mut t = tool("terminal", "/bin/true");
        t.id = "t".into();
        t.opens_dir = false;
        let d = tempfile::tempdir().unwrap();
        let req = LaunchRequest { id: "t".into(), cwd: Some(d.path().to_string_lossy().into()), file: None };
        assert!(launch(&[t], &req).is_err());
    }
}
