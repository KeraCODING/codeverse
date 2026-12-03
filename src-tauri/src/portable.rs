//! Portable mode: when the executable's file name contains "portable", everything the app stores
//! lives in a `GhostCoder-Data` folder next to it (web storage, the SQLite database, backups), so the
//! whole app can be carried on a USB stick. API keys stay in the OS credential store on purpose.

use std::path::{Path, PathBuf};
use std::sync::OnceLock;

static DIR: OnceLock<Option<PathBuf>> = OnceLock::new();

/// Portable data folder for an executable path, or None for an installed app.
pub fn data_dir_for(exe: &Path) -> Option<PathBuf> {
    let name = exe.file_name()?.to_string_lossy().to_lowercase();
    if !name.contains("portable") {
        return None;
    }
    Some(exe.parent()?.join("GhostCoder-Data"))
}

/// Resolved once at startup.
pub fn data_dir() -> Option<&'static PathBuf> {
    DIR.get_or_init(|| std::env::current_exe().ok().and_then(|e| data_dir_for(&e))).as_ref()
}

/// SQLite connection string the frontend should open.
pub fn db_url() -> String {
    match data_dir() {
        Some(d) => format!("sqlite:{}", d.join("user.db").display()),
        None => "sqlite:user.db".into(),
    }
}

/// Must run before any webview exists: points WebView2's profile (localStorage, IndexedDB) into the folder.
pub fn prepare() {
    if let Some(d) = data_dir() {
        let web = d.join("webview");
        if std::fs::create_dir_all(&web).is_ok() {
            std::env::set_var("WEBVIEW2_USER_DATA_FOLDER", &web);
        }
    }
}

#[tauri::command]
pub fn portable_info() -> (bool, String) {
    (data_dir().is_some(), db_url())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_portable_names_switch_mode() {
        let p = data_dir_for(Path::new("/usb/GhostCoder_1.1.0_x64-portable.exe")).unwrap();
        assert_eq!(p, Path::new("/usb/GhostCoder-Data"));
        assert!(data_dir_for(Path::new("/apps/GhostCoder.exe")).is_none());
        assert!(data_dir_for(Path::new("/apps/codeverse")).is_none());
    }
}
