// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! Windows GUI detection.
//!
//! * Start Menu apps via `Get-StartApps` — covers classic installers *and* Store/MSIX apps
//!   (ChatGPT, Copilot). Each yields an AppUserModelID launched as `shell:AppsFolder\<AppID>`.
//! * Uninstall registry keys (HKCU + HKLM, read-only) for versions.
//!
//! Nothing here needs administrator rights.
#[cfg(windows)]
use super::known::match_gui_name;
use super::known::normalize;
#[cfg(windows)]
use super::model::DetectorOutput;

pub const APPS_FOLDER_PREFIX: &str = "shell:AppsFolder\\";

#[derive(Debug, PartialEq)]
pub struct StartApp {
    pub name: String,
    pub app_id: String,
}

/// `Get-StartApps | ConvertTo-Json` emits an object for one result, an array otherwise.
pub fn parse_start_apps_json(json: &str) -> Result<Vec<StartApp>, String> {
    let json = json.trim().trim_start_matches('\u{feff}');
    if json.is_empty() {
        return Ok(Vec::new());
    }
    let v: serde_json::Value =
        serde_json::from_str(json).map_err(|e| format!("Get-StartApps output: {e}"))?;
    let items = match v {
        serde_json::Value::Array(a) => a,
        o @ serde_json::Value::Object(_) => vec![o],
        _ => return Err("Get-StartApps output: unexpected JSON".into()),
    };
    Ok(items
        .into_iter()
        .filter_map(|i| {
            Some(StartApp {
                name: i.get("Name")?.as_str()?.to_string(),
                app_id: i.get("AppID")?.as_str()?.to_string(),
            })
        })
        .collect())
}

#[derive(Debug, Clone)]
pub struct UninstallEntry {
    pub display_name: String,
    pub version: Option<String>,
}

/// Version from the uninstall entry whose name starts with the app's display name.
pub fn version_for(name: &str, entries: &[UninstallEntry]) -> Option<String> {
    let n = normalize(name);
    entries
        .iter()
        .find(|e| {
            let d = normalize(&e.display_name);
            d == n
                || (d.starts_with(&n)
                    && d[n.len()..]
                        .chars()
                        .next()
                        .is_some_and(|c| c.is_ascii_digit()))
        })
        .and_then(|e| e.version.clone())
}

#[cfg(windows)]
fn uninstall_entries() -> Vec<UninstallEntry> {
    use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE, KEY_READ};
    use winreg::RegKey;
    let roots = [
        (
            HKEY_CURRENT_USER,
            r"Software\Microsoft\Windows\CurrentVersion\Uninstall",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\Microsoft\Windows\CurrentVersion\Uninstall",
        ),
        (
            HKEY_LOCAL_MACHINE,
            r"Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall",
        ),
    ];
    let mut out = Vec::new();
    for (hive, path) in roots {
        let Ok(key) = RegKey::predef(hive).open_subkey_with_flags(path, KEY_READ) else {
            continue;
        };
        for sub in key.enum_keys().flatten() {
            let Ok(k) = key.open_subkey_with_flags(&sub, KEY_READ) else {
                continue;
            };
            let Ok(display_name) = k.get_value::<String, _>("DisplayName") else {
                continue;
            };
            out.push(UninstallEntry {
                display_name,
                version: k.get_value::<String, _>("DisplayVersion").ok(),
            });
        }
    }
    out
}

#[cfg(windows)]
pub async fn detect() -> DetectorOutput {
    use super::exec::run_capture;
    use super::model::Candidate;
    use std::time::Duration;

    let mut out = DetectorOutput::default();
    let script = "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-StartApps | Select-Object Name,AppID | ConvertTo-Json -Compress";
    let res = run_capture(
        "powershell.exe",
        &[
            "-NoProfile",
            "-NonInteractive",
            "-ExecutionPolicy",
            "Bypass",
            "-Command",
            script,
        ],
        Duration::from_secs(30),
    )
    .await;
    let apps = match res {
        Ok(c) if c.success => match parse_start_apps_json(&String::from_utf8_lossy(&c.stdout)) {
            Ok(a) => a,
            Err(e) => {
                out.errors.push(e);
                return out;
            }
        },
        Ok(c) => {
            out.errors.push(format!(
                "Get-StartApps failed: {}",
                String::from_utf8_lossy(&c.stderr).trim()
            ));
            return out;
        }
        Err(e) => {
            out.errors.push(e);
            return out;
        }
    };
    out.log.push(format!(
        "windows: {} Start Menu entries inspected",
        apps.len()
    ));

    let entries = tokio::task::spawn_blocking(uninstall_entries)
        .await
        .unwrap_or_default();
    out.log.push(format!(
        "windows: {} uninstall registry entries read",
        entries.len()
    ));

    for a in apps {
        if let Some(app) = match_gui_name(&a.name) {
            let mut c = Candidate::new(
                app,
                "windows",
                format!("{APPS_FOLDER_PREFIX}{}", a.app_id),
                "start_menu",
                true,
            );
            c.version = version_for(&a.name, &entries);
            out.candidates.push(c);
        }
    }
    out.scopes.add("windows", None);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_object_and_array() {
        let one = r#"{"Name":"Claude","AppID":"com.squirrel.AnthropicClaude.claude"}"#;
        assert_eq!(parse_start_apps_json(one).unwrap().len(), 1);
        let many = "\u{feff}[{\"Name\":\"ChatGPT\",\"AppID\":\"OpenAI.ChatGPT-Desktop_2p2nqsd0c76g0!ChatGPT\"},{\"Name\":\"Notepad\",\"AppID\":\"x\"},{\"Name\":null}]";
        let v = parse_start_apps_json(many).unwrap();
        assert_eq!(v.len(), 2);
        assert_eq!(v[0].name, "ChatGPT");
        assert!(parse_start_apps_json("").unwrap().is_empty());
        assert!(parse_start_apps_json("garbage").is_err());
    }

    #[test]
    fn version_lookup() {
        let e = vec![
            UninstallEntry {
                display_name: "LM Studio 0.3.30".into(),
                version: Some("0.3.30".into()),
            },
            UninstallEntry {
                display_name: "Claude".into(),
                version: Some("1.0.211".into()),
            },
            UninstallEntry {
                display_name: "Jandex Browser".into(),
                version: Some("9".into()),
            },
        ];
        assert_eq!(version_for("LM Studio", &e).as_deref(), Some("0.3.30"));
        assert_eq!(version_for("Claude", &e).as_deref(), Some("1.0.211"));
        assert_eq!(version_for("Jan", &e), None);
    }
}
