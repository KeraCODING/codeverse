// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! Linux GUI detection: freedesktop `.desktop` entries (system, user, Flatpak, Snap) and AppImages.
use super::known::{match_appimage, match_gui_name};
use super::model::{Candidate, DetectorOutput};
use std::path::{Path, PathBuf};

#[derive(Debug, PartialEq)]
pub struct DesktopEntry {
    pub name: String,
    pub hidden: bool,
}

/// Parse the `[Desktop Entry]` group of a .desktop file (unlocalized Name only).
pub fn parse_desktop_entry(content: &str) -> Option<DesktopEntry> {
    let mut in_main = false;
    let (mut name, mut kind, mut hidden) = (None, None, false);
    for line in content.lines().map(str::trim) {
        if line.starts_with('[') {
            in_main = line == "[Desktop Entry]";
            continue;
        }
        if !in_main {
            continue;
        }
        if let Some((k, v)) = line.split_once('=') {
            match k.trim() {
                "Name" => name = Some(v.trim().to_string()),
                "Type" => kind = Some(v.trim().to_string()),
                "NoDisplay" | "Hidden" if v.trim().eq_ignore_ascii_case("true") => hidden = true,
                _ => {}
            }
        }
    }
    if kind.as_deref().is_some_and(|k| k != "Application") {
        return None;
    }
    Some(DesktopEntry {
        name: name?,
        hidden,
    })
}

pub fn desktop_dirs(home: Option<&Path>) -> Vec<PathBuf> {
    let mut d: Vec<PathBuf> = [
        "/usr/share/applications",
        "/usr/local/share/applications",
        "/var/lib/flatpak/exports/share/applications",
        "/var/lib/snapd/desktop/applications",
    ]
    .iter()
    .map(PathBuf::from)
    .collect();
    if let Some(h) = home {
        d.push(h.join(".local/share/applications"));
        d.push(h.join(".local/share/flatpak/exports/share/applications"));
    }
    d
}

pub fn scan_desktop_dirs(dirs: &[PathBuf], out: &mut DetectorOutput) {
    for dir in dirs {
        let Ok(rd) = std::fs::read_dir(dir) else {
            continue;
        };
        for entry in rd.flatten() {
            let p = entry.path();
            if p.extension().and_then(|e| e.to_str()) != Some("desktop") {
                continue;
            }
            let Ok(content) = std::fs::read_to_string(&p) else {
                continue;
            };
            let Some(de) = parse_desktop_entry(&content) else {
                continue;
            };
            if de.hidden {
                continue;
            }
            if let Some(app) = match_gui_name(&de.name) {
                out.candidates.push(Candidate::new(
                    app,
                    "linux",
                    p.to_string_lossy().into_owned(),
                    "desktop_entry",
                    true,
                ));
            }
        }
    }
}

pub fn scan_appimages(dirs: &[PathBuf], out: &mut DetectorOutput) {
    for dir in dirs {
        let Ok(rd) = std::fs::read_dir(dir) else {
            continue;
        };
        for entry in rd.flatten() {
            let name = entry.file_name().to_string_lossy().into_owned();
            if let Some(app) = match_appimage(&name) {
                if entry.path().is_file() {
                    out.candidates.push(Candidate::new(
                        app,
                        "linux",
                        entry.path().to_string_lossy().into_owned(),
                        "appimage",
                        true,
                    ));
                }
            }
        }
    }
}

pub fn detect(extra: &[PathBuf]) -> DetectorOutput {
    let home = std::env::var_os("HOME").map(PathBuf::from);
    let mut out = DetectorOutput::default();
    let dirs = desktop_dirs(home.as_deref());
    scan_desktop_dirs(&dirs, &mut out);
    let mut app_dirs: Vec<PathBuf> = home
        .iter()
        .flat_map(|h| {
            [
                h.join("Applications"),
                h.join("Downloads"),
                h.join("Desktop"),
                h.clone(),
            ]
        })
        .collect();
    app_dirs.extend(extra.iter().cloned());
    scan_appimages(&app_dirs, &mut out);
    out.log.push(format!(
        "linux: {} desktop folders, {} AppImage folders",
        dirs.len(),
        app_dirs.len()
    ));
    out.scopes.add("linux", None);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_main_group_only() {
        let s = "[Desktop Entry]\nType=Application\nName=LM Studio\nName[de]=X\nExec=lm\n[Desktop Action new]\nName=Other\n";
        assert_eq!(
            parse_desktop_entry(s),
            Some(DesktopEntry {
                name: "LM Studio".into(),
                hidden: false
            })
        );
        assert!(parse_desktop_entry("[Desktop Entry]\nType=Link\nName=Jan\n").is_none());
        assert!(
            parse_desktop_entry("[Desktop Entry]\nName=Jan\nNoDisplay=true\n")
                .unwrap()
                .hidden
        );
    }

    #[test]
    fn scans_folders() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(
            dir.path().join("jan.desktop"),
            "[Desktop Entry]\nType=Application\nName=Jan\n",
        )
        .unwrap();
        std::fs::write(
            dir.path().join("gimp.desktop"),
            "[Desktop Entry]\nType=Application\nName=GIMP\n",
        )
        .unwrap();
        std::fs::write(dir.path().join("Cursor-1.0.AppImage"), "x").unwrap();
        let mut out = DetectorOutput::default();
        scan_desktop_dirs(&[dir.path().to_path_buf()], &mut out);
        scan_appimages(&[dir.path().to_path_buf()], &mut out);
        let keys: Vec<_> = out.candidates.iter().map(|c| c.key).collect();
        assert_eq!(keys.len(), 2);
        assert!(keys.contains(&"jan") && keys.contains(&"cursor"));
    }
}
