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

/// Developer Tools: detect the allowlisted developer applications on this computer.
#[tauri::command]
pub async fn devtools_detect(state: State<'_, AiState>) -> Result<Vec<aicenter::devtools::DevTool>, ()> {
    Ok(aicenter::devtools_detect(&state).await)
}

/// Developer Tools: open a detected tool, optionally in a validated folder or with a solution file.
#[tauri::command]
pub async fn devtools_launch(state: State<'_, AiState>, req: aicenter::devtools::LaunchRequest) -> AppResult<u32> {
    aicenter::devtools_launch(&state, &req)
}
