//! Ghost Code Studio backend: workspace files, embedded terminals, Project Factory builds,
//! Git, new-project templates and AI providers (Ghost Mentor). Tauri-independent, so it is
//! unit-tested on its own; `studio_commands.rs` exposes it to the web view.
pub mod ai;
pub mod build;
pub mod fsops;
pub mod git;
pub mod scaffold;
pub mod term;

use crate::aicenter::error::{AppError, AppResult};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU32};
use std::sync::{Arc, Mutex};

#[derive(Default)]
pub struct StudioState {
    pub root: Mutex<Option<PathBuf>>,
    pub terms: term::Terminals,
    pub builds: Mutex<HashMap<u32, std::process::Child>>,
    pub next_id: AtomicU32,
    pub chats: Mutex<HashMap<u32, Arc<AtomicBool>>>,
}

impl StudioState {
    /// The open workspace folder, or an error asking the user to open one.
    pub fn root(&self) -> AppResult<PathBuf> {
        self.root
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone()
            .ok_or_else(|| AppError::NotFound("no folder is open; open a project folder first".into()))
    }
}
