// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
use super::known::{AppKind, KnownApp};

/// One thing a detector found. `path` is how AI Hub will launch it:
/// an executable, a `.desktop` file, an AppImage, a `shell:AppsFolder\<AppID>`
/// URI (Windows Start Menu / Store apps) or an absolute path inside a WSL distro.
#[derive(Debug, Clone, PartialEq)]
pub struct Candidate {
    pub key: &'static str,
    pub name: String,
    pub kind: AppKind,
    pub platform: &'static str,
    pub wsl_distro: Option<String>,
    pub path: String,
    pub version: Option<String>,
    pub detector: &'static str,
    /// True when found by display name (GUI), false when found as an executable.
    pub is_gui: bool,
}

impl Candidate {
    pub fn new(
        app: &'static KnownApp,
        platform: &'static str,
        path: String,
        detector: &'static str,
        is_gui: bool,
    ) -> Self {
        Self {
            key: app.key,
            name: app.name.to_string(),
            kind: app.kind,
            platform,
            wsl_distro: None,
            path,
            version: None,
            detector,
            is_gui,
        }
    }
}

/// Which (platform, distro) scopes were scanned successfully. Only apps inside
/// a successfully scanned scope can be marked "missing".
#[derive(Debug, Default, Clone)]
pub struct Scopes(pub Vec<(String, Option<String>)>);

impl Scopes {
    pub fn add(&mut self, platform: &str, distro: Option<&str>) {
        let s = (platform.to_string(), distro.map(str::to_string));
        if !self.0.contains(&s) {
            self.0.push(s);
        }
    }
}

#[derive(Debug, Default)]
pub struct DetectorOutput {
    pub candidates: Vec<Candidate>,
    pub scopes: Scopes,
    pub log: Vec<String>,
    pub errors: Vec<String>,
}

impl DetectorOutput {
    pub fn merge(&mut self, other: DetectorOutput) {
        self.candidates.extend(other.candidates);
        for s in other.scopes.0 {
            if !self.scopes.0.contains(&s) {
                self.scopes.0.push(s);
            }
        }
        self.log.extend(other.log);
        self.errors.extend(other.errors);
    }
}
