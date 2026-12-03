// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! Live host information (OS, CPU, memory) read through `sysinfo`.
use serde::Serialize;
#[cfg(not(target_os = "ios"))]
use sysinfo::System;
/// The host-information source; iOS does not allow reading other processes, so it has its own.
#[cfg(not(target_os = "ios"))]
pub type Sys = System;
#[cfg(target_os = "ios")]
#[derive(Default)]
pub struct Sys;
#[cfg(target_os = "ios")]
impl Sys {
    pub fn new() -> Self {
        Sys
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemSnapshot {
    pub os_name: Option<String>,
    pub os_version: Option<String>,
    pub kernel_version: Option<String>,
    pub host_name: Option<String>,
    pub arch: String,
    pub platform: String,
    pub cpu_count: usize,
    pub cpu_usage_percent: f32,
    pub memory_total_bytes: u64,
    pub memory_used_bytes: u64,
    pub uptime_secs: u64,
    pub app_version: String,
}

/// Current platform family as used across AI Hub (`windows` | `linux` | `macos`).
pub fn platform() -> &'static str {
    if cfg!(target_os = "windows") {
        "windows"
    } else if cfg!(target_os = "macos") {
        "macos"
    } else {
        "linux"
    }
}

/// Refreshes CPU and memory and returns a snapshot. CPU usage is computed
/// against the previous refresh, so the first call after startup may read 0.
#[cfg(target_os = "ios")]
pub fn snapshot(_sys: &mut Sys) -> SystemSnapshot {
    SystemSnapshot {
        os_name: Some("iOS".into()),
        os_version: None,
        kernel_version: None,
        host_name: None,
        arch: std::env::consts::ARCH.to_string(),
        platform: "ios".into(),
        cpu_count: std::thread::available_parallelism().map(|n| n.get()).unwrap_or(1),
        cpu_usage_percent: 0.0,
        memory_total_bytes: 0,
        memory_used_bytes: 0,
        uptime_secs: 0,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

#[cfg(not(target_os = "ios"))]
pub fn snapshot(sys: &mut System) -> SystemSnapshot {
    sys.refresh_cpu_usage();
    sys.refresh_memory();
    SystemSnapshot {
        os_name: System::name(),
        os_version: System::long_os_version(),
        kernel_version: System::kernel_version(),
        host_name: System::host_name(),
        arch: std::env::consts::ARCH.to_string(),
        platform: platform().to_string(),
        cpu_count: sys.cpus().len(),
        cpu_usage_percent: sys.global_cpu_usage(),
        memory_total_bytes: sys.total_memory(),
        memory_used_bytes: sys.used_memory(),
        uptime_secs: System::uptime(),
        app_version: env!("CARGO_PKG_VERSION").to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn snapshot_reports_real_hardware() {
        let mut sys = System::new();
        let s = snapshot(&mut sys);
        assert!(s.cpu_count > 0);
        assert!(s.memory_total_bytes > 0);
        assert!(s.memory_used_bytes <= s.memory_total_bytes);
        assert_eq!(s.platform, platform());
    }
}
