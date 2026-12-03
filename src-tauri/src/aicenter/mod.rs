//! GhostCoder AI Control Center (backend).
//!
//! Finds AI desktop apps, CLI agents and local runtimes, reports CPU / memory, and launches
//! a detected tool. Launching is only possible by the id of an item from the latest scan,
//! so the frontend can never ask the backend to run an arbitrary path or command line.
// Detectors for every platform live side by side; each build uses only its own.
#[allow(dead_code)]
pub mod detection;
pub mod devtools;
pub mod error;
pub mod launch;
pub mod system;

use detection::model::Candidate;
use error::{AppError, AppResult};
use serde::Serialize;
use std::collections::HashSet;
use std::sync::Mutex;

/// What `launch::plan` needs to know about an application.
#[derive(Debug, Clone)]
pub struct AppRecord {
    #[allow(dead_code)]
    pub id: String,
    pub name: String,
    pub kind: String,
    pub platform: String,
    pub wsl_distro: Option<String>,
    pub executable_path: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectedApp {
    pub id: String,
    pub key: String,
    pub name: String,
    pub kind: String,
    pub platform: String,
    pub wsl_distro: Option<String>,
    pub path: String,
    pub version: Option<String>,
    pub detector: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ScanResult {
    pub platform: String,
    pub apps: Vec<DetectedApp>,
    pub errors: Vec<String>,
    pub duration_ms: u64,
}

#[derive(Default)]
pub struct AiState {
    pub sys: Mutex<Option<sysinfo::System>>,
    pub last_scan: Mutex<Vec<DetectedApp>>,
    pub scan_lock: tokio::sync::Mutex<()>,
    pub devtools: Mutex<Vec<devtools::DevTool>>,
}

/// Stable, path-based id (FNV-1a), so favorites survive rescans.
pub fn stable_id(c: &Candidate) -> String {
    let mut h: u64 = 0xcbf2_9ce4_8422_2325;
    let src = format!("{}|{}|{}|{}", c.key, c.platform, c.wsl_distro.as_deref().unwrap_or(""), c.path);
    for b in src.as_bytes() {
        h ^= u64::from(*b);
        h = h.wrapping_mul(0x0100_0000_01b3);
    }
    format!("{h:016x}")
}

/// Turn raw detector candidates into a de-duplicated, sorted list.
pub fn to_apps(cands: Vec<Candidate>) -> Vec<DetectedApp> {
    let mut seen = HashSet::new();
    let mut apps: Vec<DetectedApp> = cands
        .into_iter()
        .filter_map(|c| {
            let id = stable_id(&c);
            if !seen.insert(id.clone()) {
                return None;
            }
            Some(DetectedApp {
                id,
                key: c.key.to_string(),
                name: c.name.clone(),
                kind: c.kind.as_str().to_string(),
                platform: c.platform.to_string(),
                wsl_distro: c.wsl_distro.clone(),
                path: c.path.clone(),
                version: c.version.clone(),
                detector: c.detector.to_string(),
            })
        })
        .collect();
    apps.sort_by(|a, b| a.kind.cmp(&b.kind).then(a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    apps
}

pub async fn scan(state: &AiState) -> AppResult<ScanResult> {
    let _guard = state
        .scan_lock
        .try_lock()
        .map_err(|_| AppError::Conflict("a scan is already running".into()))?;
    let started = std::time::Instant::now();
    let out = detection::collect(&[]).await;
    let apps = to_apps(out.candidates);
    *state.last_scan.lock().unwrap_or_else(|e| e.into_inner()) = apps.clone();
    Ok(ScanResult {
        platform: system::platform().to_string(),
        apps,
        errors: out.errors,
        duration_ms: started.elapsed().as_millis() as u64,
    })
}

/// Launch an item from the latest scan by id. Returns the PID when the OS reports one.
pub fn launch_by_id(state: &AiState, id: &str) -> AppResult<Option<u32>> {
    let app = state
        .last_scan
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .iter()
        .find(|a| a.id == id)
        .cloned()
        .ok_or_else(|| AppError::NotFound(format!("application {id}; run a scan first")))?;
    let rec = AppRecord {
        id: app.id,
        name: app.name,
        kind: app.kind,
        platform: app.platform,
        wsl_distro: app.wsl_distro,
        executable_path: Some(app.path),
    };
    let env = launch::discover_env("");
    let plan = launch::plan(&rec, &env)?;
    let spawned = launch::spawn(&plan)?;
    if let Some(mut child) = spawned.child {
        // Reap the child in the background so it never becomes a zombie.
        tokio::spawn(async move {
            let _ = child.wait().await;
        });
    }
    Ok(spawned.pid)
}

pub async fn devtools_detect(state: &AiState) -> Vec<devtools::DevTool> {
    let tools = devtools::detect().await;
    *state.devtools.lock().unwrap_or_else(|e| e.into_inner()) = tools.clone();
    tools
}

pub fn devtools_launch(state: &AiState, req: &devtools::LaunchRequest) -> AppResult<u32> {
    let tools = state.devtools.lock().unwrap_or_else(|e| e.into_inner()).clone();
    devtools::launch(&tools, req)
}

pub fn system_snapshot(state: &AiState) -> system::SystemSnapshot {
    let mut guard = state.sys.lock().unwrap_or_else(|e| e.into_inner());
    let sys = guard.get_or_insert_with(sysinfo::System::new);
    system::snapshot(sys)
}

#[cfg(test)]
mod tests {
    use super::*;
    use detection::known::AppKind;

    fn cand(key: &'static str, path: &str) -> Candidate {
        Candidate {
            key,
            name: key.to_string(),
            kind: AppKind::Cli,
            platform: "linux",
            wsl_distro: None,
            path: path.into(),
            version: None,
            detector: "path",
            is_gui: false,
        }
    }

    #[test]
    fn duplicates_are_removed_and_ids_are_stable() {
        let a = to_apps(vec![cand("ollama", "/usr/bin/ollama"), cand("ollama", "/usr/bin/ollama")]);
        assert_eq!(a.len(), 1);
        let b = to_apps(vec![cand("ollama", "/usr/bin/ollama")]);
        assert_eq!(a[0].id, b[0].id);
    }

    #[test]
    fn launch_requires_an_id_from_the_last_scan() {
        let state = AiState::default();
        let err = launch_by_id(&state, "not-scanned").unwrap_err();
        assert_eq!(err.code(), "notFound");
    }

    #[tokio::test]
    async fn scan_runs_and_rejects_parallel_scans() {
        let state = AiState::default();
        let guard = state.scan_lock.lock().await;
        assert_eq!(scan(&state).await.unwrap_err().code(), "conflict");
        drop(guard);
        let r = scan(&state).await.unwrap();
        assert_eq!(r.platform, system::platform());
    }
}
