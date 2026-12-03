//! Tauri commands for Ghost Code Studio, Project Factory, Git, terminals and Ghost Mentor.
//! Thin wrappers over `studio`; streaming results use IPC channels.
use crate::aicenter::{self, error::AppResult, AiState};
use crate::studio::{ai, build, fsops, git, scaffold, term, StudioState};
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant, SystemTime};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager, State};

// ------------------------------------------------------------------ workspace + files

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Workspace {
    root: String,
    name: String,
}

#[tauri::command]
pub fn studio_open(state: State<'_, StudioState>, dir: String) -> AppResult<Workspace> {
    let root = fsops::open_root(&dir)?;
    let name = root.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_else(|| root.to_string_lossy().to_string());
    *state.root.lock().unwrap_or_else(|e| e.into_inner()) = Some(root.clone());
    Ok(Workspace { root: root.to_string_lossy().into(), name })
}

#[tauri::command]
pub fn studio_close(state: State<'_, StudioState>) {
    *state.root.lock().unwrap_or_else(|e| e.into_inner()) = None;
}

#[tauri::command]
pub fn fs_list(state: State<'_, StudioState>, rel: String) -> AppResult<Vec<fsops::Entry>> {
    fsops::list_dir(&state.root()?, &rel)
}

#[tauri::command]
pub fn fs_read(state: State<'_, StudioState>, rel: String) -> AppResult<fsops::TextFile> {
    fsops::read_text(&state.root()?, &rel)
}

#[tauri::command]
pub fn fs_write(state: State<'_, StudioState>, rel: String, content: String, expected_ms: Option<u64>) -> AppResult<u64> {
    fsops::write_text(&state.root()?, &rel, &content, expected_ms)
}

#[tauri::command]
pub fn fs_create(state: State<'_, StudioState>, rel: String, dir: bool) -> AppResult<()> {
    fsops::create(&state.root()?, &rel, dir)
}

#[tauri::command]
pub fn fs_rename(state: State<'_, StudioState>, from: String, to: String) -> AppResult<()> {
    fsops::rename(&state.root()?, &from, &to)
}

#[tauri::command]
pub fn fs_trash(state: State<'_, StudioState>, rel: String) -> AppResult<()> {
    fsops::trash(&state.root()?, &rel)
}

#[tauri::command]
pub async fn fs_search(state: State<'_, StudioState>, query: String) -> AppResult<Vec<fsops::SearchHit>> {
    let root = state.root()?;
    tokio::task::spawn_blocking(move || fsops::search(&root, &query, 500)).await.unwrap_or(Ok(vec![]))
}

/// Shows a file of the workspace (or the folder itself) in Explorer / Finder / the file manager.
#[tauri::command]
pub fn fs_reveal(app: AppHandle, state: State<'_, StudioState>, rel: String) -> AppResult<()> {
    let p = fsops::resolve(&state.root()?, &rel, true)?;
    use tauri_plugin_opener::OpenerExt;
    app.opener().reveal_item_in_dir(p).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))
}

/// Opens an https link in the default browser. Only a fixed set of sites is allowed.
#[tauri::command]
pub fn open_link(app: AppHandle, url: String) -> AppResult<()> {
    const ALLOWED: &[&str] = &[
        "https://github.com/knownns/", "https://ollama.com/", "https://www.kali.org/", "https://learn.microsoft.com/", "https://code.visualstudio.com/",
        "https://visualstudio.microsoft.com/", "https://aka.ms/", "https://developer.mozilla.org/", "https://docs.python.org/", "https://doc.rust-lang.org/",
        "https://platform.openai.com/", "https://console.anthropic.com/", "https://aistudio.google.com/", "https://github.com/storytold/craft-anything",
    ];
    if !ALLOWED.iter().any(|a| url.starts_with(a)) || url.contains(char::is_whitespace) {
        return Err(aicenter::error::AppError::Launch("this link is not allowed".into()));
    }
    use tauri_plugin_opener::OpenerExt;
    app.opener().open_url(url, None::<&str>).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))
}

#[tauri::command]
pub fn scaffold_create(state: State<'_, StudioState>, parent: String, name: String, template: String) -> AppResult<Workspace> {
    let parent = fsops::open_root(&parent)?;
    let dir = scaffold::create(&parent, &name, &template)?;
    let root = fsops::open_root(&dir.to_string_lossy())?;
    *state.root.lock().unwrap_or_else(|e| e.into_inner()) = Some(root.clone());
    Ok(Workspace { root: root.to_string_lossy().into(), name })
}

// ------------------------------------------------------------------ terminals

#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum TermEvent {
    Data { data: String },
    Exit,
}

async fn tools(ai: &AiState) -> Vec<aicenter::devtools::DevTool> {
    let cached = ai.devtools.lock().unwrap_or_else(|e| e.into_inner()).clone();
    if !cached.is_empty() || !cfg!(windows) {
        return cached;
    }
    aicenter::devtools_detect(ai).await
}

#[tauri::command]
pub async fn term_shells(ai: State<'_, AiState>) -> Result<Vec<term::ShellInfo>, ()> {
    Ok(term::available(&tools(&ai).await))
}

#[tauri::command]
pub async fn term_open(
    ai: State<'_, AiState>,
    state: State<'_, StudioState>,
    shell: String,
    cols: u16,
    rows: u16,
    on_event: Channel<TermEvent>,
) -> AppResult<u32> {
    let cwd = state.root().ok().or_else(|| std::env::var_os(if cfg!(windows) { "USERPROFILE" } else { "HOME" }).map(Into::into)).unwrap_or_else(|| ".".into());
    let (exe, args) = term::command_for(&shell, &tools(&ai).await, &cwd)?;
    let ch = on_event.clone();
    state.terms.open(&exe, &args, &cwd, cols, rows, move |data| {
        let _ = on_event.send(TermEvent::Data { data });
    }, move || {
        let _ = ch.send(TermEvent::Exit);
    })
}

#[tauri::command]
pub fn term_write(state: State<'_, StudioState>, id: u32, data: String) -> AppResult<()> {
    state.terms.write(id, &data)
}

#[tauri::command]
pub fn term_resize(state: State<'_, StudioState>, id: u32, cols: u16, rows: u16) -> AppResult<()> {
    state.terms.resize(id, cols, rows)
}

#[tauri::command]
pub fn term_close(state: State<'_, StudioState>, id: u32) {
    state.terms.close(id)
}

// ------------------------------------------------------------------ Project Factory

#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum BuildEvent {
    Line { stream: String, text: String },
    Problem { file: String, line: u32, message: String },
    Done { code: Option<i32>, cancelled: bool, duration_ms: u64, artifacts: Vec<build::Artifact> },
}

#[tauri::command]
pub fn build_detect(state: State<'_, StudioState>) -> AppResult<build::Detection> {
    Ok(build::detect(&state.root()?))
}

#[tauri::command]
pub async fn build_toolchain(state: State<'_, StudioState>, tools: Vec<String>) -> AppResult<Vec<build::ToolStatus>> {
    let root = state.root()?;
    let tools: Vec<String> = tools.into_iter().filter(|t| t.len() < 40 && t.chars().all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c))).take(30).collect();
    Ok(build::toolchain(&root, &tools).await)
}

/// Runs a recipe of the open project by id (the recipe is looked up again here, never trusted
/// from the web view).
#[tauri::command]
pub fn build_run(app: AppHandle, state: State<'_, StudioState>, recipe_id: String, on_event: Channel<BuildEvent>) -> AppResult<u32> {
    let root = state.root()?;
    let recipe = build::detect(&root)
        .recipes
        .into_iter()
        .find(|r| r.id == recipe_id)
        .ok_or_else(|| aicenter::error::AppError::NotFound("this build step is not available for the open project".into()))?;
    let started = Instant::now();
    let since = SystemTime::now() - Duration::from_secs(2);
    let ch = on_event.clone();
    let run = build::spawn(&root, &recipe, move |stream, text| {
        if let Some((file, line, message)) = build::parse_problem(&text) {
            let _ = ch.send(BuildEvent::Problem { file, line, message });
        }
        let _ = ch.send(BuildEvent::Line { stream: stream.into(), text });
    })?;
    let id = state.next_id.fetch_add(1, Ordering::Relaxed) + 1;
    state.builds.lock().unwrap_or_else(|e| e.into_inner()).insert(id, run.child);
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_millis(150));
        let st = app.state::<StudioState>();
        let mut builds = st.builds.lock().unwrap_or_else(|e| e.into_inner());
        let Some(child) = builds.get_mut(&id) else {
            // Removed by cancel.
            let _ = on_event.send(BuildEvent::Done { code: None, cancelled: true, duration_ms: started.elapsed().as_millis() as u64, artifacts: vec![] });
            return;
        };
        if let Ok(Some(status)) = child.try_wait() {
            builds.remove(&id);
            drop(builds);
            std::thread::sleep(Duration::from_millis(200)); // let the output threads flush
            let artifacts = build::artifacts(&root, since);
            let _ = on_event.send(BuildEvent::Done { code: status.code(), cancelled: false, duration_ms: started.elapsed().as_millis() as u64, artifacts });
            return;
        }
    });
    Ok(id)
}

#[tauri::command]
pub fn build_cancel(state: State<'_, StudioState>, id: u32) {
    if let Some(mut child) = state.builds.lock().unwrap_or_else(|e| e.into_inner()).remove(&id) {
        build::kill_tree(&mut child);
        let _ = child.wait();
    }
}

// ------------------------------------------------------------------ Git

#[tauri::command]
pub async fn git_status(state: State<'_, StudioState>) -> AppResult<git::Status> {
    git::status(&state.root()?).await
}
#[tauri::command]
pub async fn git_diff(state: State<'_, StudioState>, path: String, staged: bool) -> AppResult<String> {
    git::diff(&state.root()?, &path, staged).await
}
#[tauri::command]
pub async fn git_stage(state: State<'_, StudioState>, paths: Vec<String>, add: bool) -> AppResult<()> {
    git::stage(&state.root()?, &paths, add).await
}
#[tauri::command]
pub async fn git_commit(state: State<'_, StudioState>, message: String) -> AppResult<String> {
    git::commit(&state.root()?, &message).await
}
#[tauri::command]
pub async fn git_log(state: State<'_, StudioState>, n: u32) -> AppResult<Vec<git::Commit>> {
    git::log(&state.root()?, n).await
}
#[tauri::command]
pub async fn git_branches(state: State<'_, StudioState>) -> AppResult<Vec<String>> {
    git::branches(&state.root()?).await
}
#[tauri::command]
pub async fn git_checkout(state: State<'_, StudioState>, branch: String, create: bool) -> AppResult<()> {
    git::checkout(&state.root()?, &branch, create).await
}
#[tauri::command]
pub async fn git_init(state: State<'_, StudioState>) -> AppResult<()> {
    git::init(&state.root()?).await
}
#[tauri::command]
pub async fn git_sync(state: State<'_, StudioState>, push: bool) -> AppResult<String> {
    git::sync(&state.root()?, push).await
}

// ------------------------------------------------------------------ Ghost Mentor (AI)

#[derive(Clone, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ChatEvent {
    Text { text: String },
    Done,
    Error { message: String },
}

#[tauri::command]
pub fn ai_key_set(provider: String, key: String) -> AppResult<()> {
    ai::set_key(&provider, &key)
}
#[tauri::command]
pub fn ai_key_has(provider: String) -> bool {
    ai::has_key(&provider)
}
#[tauri::command]
pub fn ai_key_delete(provider: String) -> AppResult<()> {
    ai::delete_key(&provider)
}

#[tauri::command]
pub fn ai_chat(state: State<'_, StudioState>, req: ai::ChatRequest, on_event: Channel<ChatEvent>) -> u32 {
    let id = state.next_id.fetch_add(1, Ordering::Relaxed) + 1;
    let cancel = Arc::new(AtomicBool::new(false));
    state.chats.lock().unwrap_or_else(|e| e.into_inner()).insert(id, cancel.clone());
    tauri::async_runtime::spawn(async move {
        let ch = on_event.clone();
        let r = ai::chat(req, cancel, move |text| {
            let _ = ch.send(ChatEvent::Text { text });
        })
        .await;
        let _ = match r {
            Ok(()) => on_event.send(ChatEvent::Done),
            Err(e) => on_event.send(ChatEvent::Error { message: e.to_string() }),
        };
    });
    id
}

#[tauri::command]
pub fn ai_chat_cancel(state: State<'_, StudioState>, id: u32) {
    if let Some(c) = state.chats.lock().unwrap_or_else(|e| e.into_inner()).remove(&id) {
        c.store(true, Ordering::Relaxed);
    }
}

// ------------------------------------------------------------------ desktop: HUD window

/// Shows or hides the Ghost Mini HUD: a small always-on-top window with live status.
#[tauri::command]
pub fn hud_toggle(app: AppHandle) -> AppResult<bool> {
    #[cfg(mobile)]
    {
        let _ = app;
        Err(aicenter::error::AppError::Launch("the Mini HUD is a desktop feature".into()))
    }
    #[cfg(desktop)]
    hud_toggle_desktop(app)
}

#[cfg(desktop)]
fn hud_toggle_desktop(app: AppHandle) -> AppResult<bool> {
    if let Some(w) = app.get_webview_window("hud") {
        let _ = w.close();
        return Ok(false);
    }
    tauri::WebviewWindowBuilder::new(&app, "hud", tauri::WebviewUrl::App("index.html#/hud".into()))
        .title("GhostCoder HUD")
        .inner_size(300.0, 200.0)
        .min_inner_size(220.0, 120.0)
        .always_on_top(true)
        .decorations(false)
        .skip_taskbar(true)
        .resizable(true)
        .build()
        .map_err(|e| aicenter::error::AppError::Launch(e.to_string()))?;
    Ok(true)
}

/// Phones have no folder picker for arbitrary folders: projects live in the app's own storage.
#[tauri::command]
pub fn mobile_projects_dir(app: AppHandle) -> AppResult<String> {
    let dir = app.path().app_data_dir().map_err(|e| aicenter::error::AppError::Launch(e.to_string()))?.join("projects");
    std::fs::create_dir_all(&dir).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))?;
    Ok(dir.to_string_lossy().into_owned())
}

// ------------------------------------------------------------------ backups

fn backup_path(path: &str) -> AppResult<std::path::PathBuf> {
    let p = std::path::PathBuf::from(path);
    let ok_ext = p.extension().is_some_and(|e| e.eq_ignore_ascii_case("json"));
    if !p.is_absolute() || !ok_ext || path.contains('\0') || !p.parent().is_some_and(|d| d.is_dir()) {
        return Err(aicenter::error::AppError::Launch("choose a .json file in an existing folder".into()));
    }
    Ok(p)
}

/// Writes a backup to a file the user chose in the save dialog.
#[tauri::command]
pub fn backup_write(path: String, json: String) -> AppResult<()> {
    if json.len() > 64 * 1024 * 1024 {
        return Err(aicenter::error::AppError::Launch("backup too large".into()));
    }
    std::fs::write(backup_path(&path)?, json).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))
}

/// Reads a backup file the user chose in the open dialog.
#[tauri::command]
pub fn backup_read(path: String) -> AppResult<String> {
    let p = backup_path(&path)?;
    if std::fs::metadata(&p).map(|m| m.len()).unwrap_or(u64::MAX) > 64 * 1024 * 1024 {
        return Err(aicenter::error::AppError::Launch("backup too large".into()));
    }
    std::fs::read_to_string(p).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))
}

/// Daily automatic backup in the app's data folder; keeps the newest 7.
#[tauri::command]
pub fn backup_auto(app: AppHandle, json: String) -> AppResult<String> {
    let base = match crate::portable::data_dir() {
        Some(d) => d.clone(),
        None => app.path().app_data_dir().map_err(|e| aicenter::error::AppError::Launch(e.to_string()))?,
    };
    let dir = base.join("backups");
    std::fs::create_dir_all(&dir).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))?;
    let day = SystemTime::now().duration_since(SystemTime::UNIX_EPOCH).map(|d| d.as_secs() / 86_400).unwrap_or(0);
    let file = dir.join(format!("ghostcoder-{day}.json"));
    std::fs::write(&file, json).map_err(|e| aicenter::error::AppError::Launch(e.to_string()))?;
    let mut all: Vec<_> = std::fs::read_dir(&dir).map(|r| r.filter_map(Result::ok).map(|e| e.path()).collect()).unwrap_or_default();
    all.sort();
    while all.len() > 7 {
        let _ = std::fs::remove_file(all.remove(0));
    }
    Ok(file.to_string_lossy().into())
}
