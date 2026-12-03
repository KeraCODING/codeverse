// Adapted from KeraCODING/ai-hub 0.2.0: same detectors, results kept in memory instead of SQLite.
//! AI detection. Scans only well-known locations — never the whole disk — and never needs
//! administrator/root rights.
pub mod exec;
pub mod known;
pub mod linux;
pub mod model;
pub mod paths;
pub mod windows;
pub mod wsl;

use model::DetectorOutput;
use std::path::PathBuf;

/// Run every detector for this platform and merge the results.
pub async fn collect(extra: &[PathBuf]) -> DetectorOutput {
    let platform = crate::aicenter::system::platform();
    let mut out = paths::detect(platform, extra).await;
    #[cfg(windows)]
    {
        out.merge(windows::detect().await);
        out.merge(wsl::detect().await);
    }
    #[cfg(not(windows))]
    {
        let extra = extra.to_vec();
        match tokio::task::spawn_blocking(move || linux::detect(&extra)).await {
            Ok(o) => out.merge(o),
            Err(e) => out.errors.push(format!("linux detector crashed: {e}")),
        }
    }
    out
}
