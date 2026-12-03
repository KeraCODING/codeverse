//! Tauri commands for the AI Control Center. Thin wrappers over `aicenter`.
use crate::aicenter::{self, error::AppResult, system::SystemSnapshot, AiState, ScanResult};
use tauri::State;

#[tauri::command]
pub async fn ai_scan(state: State<'_, AiState>) -> AppResult<ScanResult> {
    aicenter::scan(&state).await
}

/// Launch a tool found by the latest scan. Only an id is accepted, never a path.
#[tauri::command]
pub async fn ai_launch(state: State<'_, AiState>, id: String) -> AppResult<Option<u32>> {
    aicenter::launch_by_id(&state, &id)
}

#[tauri::command]
pub fn ai_system(state: State<'_, AiState>) -> SystemSnapshot {
    aicenter::system_snapshot(&state)
}
