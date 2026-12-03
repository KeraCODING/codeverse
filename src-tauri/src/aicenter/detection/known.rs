// Ported from KeraCODING/ai-hub 0.2.0 (same author); adapted for GhostCoder.
//! Catalog of AI tools AI Hub knows how to recognise.
//!
//! Matching is deliberately strict (normalized *equality* for GUI names, exact
//! binary names for CLIs) so unrelated software is never reported as an AI tool.
//! Anything not in this list can still be registered manually.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AppKind {
    Desktop,
    Cli,
    LocalRuntime,
}

impl AppKind {
    pub fn as_str(self) -> &'static str {
        match self {
            AppKind::Desktop => "desktop",
            AppKind::Cli => "cli",
            AppKind::LocalRuntime => "local_runtime",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        match s {
            "desktop" => Some(AppKind::Desktop),
            "cli" => Some(AppKind::Cli),
            "local_runtime" => Some(AppKind::LocalRuntime),
            _ => None,
        }
    }
}

#[derive(Debug)]
pub struct KnownApp {
    /// Stable identifier, stored in `applications.metadata_json.$.key`.
    pub key: &'static str,
    pub name: &'static str,
    pub kind: AppKind,
    /// Start Menu / .desktop display names (compared after `normalize`).
    pub gui_names: &'static [&'static str],
    /// Executable names looked up on PATH (without extension).
    pub binaries: &'static [&'static str],
}

const fn app(
    key: &'static str,
    name: &'static str,
    kind: AppKind,
    gui_names: &'static [&'static str],
    binaries: &'static [&'static str],
) -> KnownApp {
    KnownApp {
        key,
        name,
        kind,
        gui_names,
        binaries,
    }
}

use AppKind::*;

pub static KNOWN_APPS: &[KnownApp] = &[
    // Desktop applications
    app("claude-desktop", "Claude", Desktop, &["Claude"], &[]),
    app("chatgpt-desktop", "ChatGPT", Desktop, &["ChatGPT"], &[]),
    app("lm-studio", "LM Studio", Desktop, &["LM Studio"], &[]),
    app("anythingllm", "AnythingLLM", Desktop, &["AnythingLLM"], &[]),
    app("jan", "Jan", Desktop, &["Jan"], &[]),
    app("msty", "Msty", Desktop, &["Msty"], &[]),
    app("gpt4all", "GPT4All", Desktop, &["GPT4All"], &[]),
    app("cursor", "Cursor", Desktop, &["Cursor"], &[]),
    app("windsurf", "Windsurf", Desktop, &["Windsurf"], &[]),
    app(
        "antigravity",
        "Google Antigravity",
        Desktop,
        &["Antigravity", "Google Antigravity"],
        &[],
    ),
    app("perplexity", "Perplexity", Desktop, &["Perplexity"], &[]),
    app(
        "microsoft-copilot",
        "Microsoft Copilot",
        Desktop,
        &["Copilot", "Microsoft Copilot"],
        &[],
    ),
    // CLI agents
    app("claude-code", "Claude Code", Cli, &[], &["claude"]),
    app("codex-cli", "OpenAI Codex CLI", Cli, &[], &["codex"]),
    app("gemini-cli", "Gemini CLI", Cli, &[], &["gemini"]),
    app("aider", "Aider", Cli, &[], &["aider"]),
    app("opencode", "OpenCode", Cli, &[], &["opencode"]),
    app("qwen-code", "Qwen Code", Cli, &[], &["qwen"]),
    app("cline-cli", "Cline CLI", Cli, &[], &["cline"]),
    app("copilot-cli", "GitHub Copilot CLI", Cli, &[], &["copilot"]),
    app(
        "cursor-agent",
        "Cursor Agent CLI",
        Cli,
        &[],
        &["cursor-agent"],
    ),
    // Local runtimes
    app("ollama", "Ollama", LocalRuntime, &["Ollama"], &["ollama"]),
    app("lms", "LM Studio CLI (lms)", LocalRuntime, &[], &["lms"]),
    app(
        "llama-cpp",
        "llama.cpp server",
        LocalRuntime,
        &[],
        &["llama-server"],
    ),
    app("localai", "LocalAI", LocalRuntime, &[], &["local-ai"]),
    app("vllm", "vLLM", LocalRuntime, &[], &["vllm"]),
    app(
        "open-webui",
        "Open WebUI",
        LocalRuntime,
        &["Open WebUI"],
        &["open-webui"],
    ),
];

/// Lower-case, alphanumerics only: "LM Studio" == "lm-studio" == "LMStudio".
pub fn normalize(s: &str) -> String {
    s.chars()
        .filter(|c| c.is_alphanumeric())
        .flat_map(|c| c.to_lowercase())
        .collect()
}

/// Known app whose GUI display name equals `display_name` (after normalization).
pub fn match_gui_name(display_name: &str) -> Option<&'static KnownApp> {
    let n = normalize(display_name);
    if n.is_empty() {
        return None;
    }
    KNOWN_APPS
        .iter()
        .find(|a| a.gui_names.iter().any(|g| normalize(g) == n))
}

/// Known app for an AppImage file name such as `LM-Studio-0.3.5-x64.AppImage`.
pub fn match_appimage(file_name: &str) -> Option<&'static KnownApp> {
    let stem = file_name
        .strip_suffix(".AppImage")
        .or_else(|| file_name.strip_suffix(".appimage"))?;
    // Name part before the first version-looking segment.
    let name_part: String = stem
        .split(['-', '_', ' '])
        .take_while(|seg| {
            !seg.chars().next().is_some_and(|c| c.is_ascii_digit()) && !seg.starts_with('v')
        })
        .collect::<Vec<_>>()
        .join(" ");
    match_gui_name(&name_part)
}

/// Every binary name AI Hub looks for, with the app it belongs to.
pub fn all_binaries() -> impl Iterator<Item = (&'static str, &'static KnownApp)> {
    KNOWN_APPS
        .iter()
        .flat_map(|a| a.binaries.iter().map(move |b| (*b, a)))
}

pub fn by_key(key: &str) -> Option<&'static KnownApp> {
    KNOWN_APPS.iter().find(|a| a.key == key)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keys_and_binaries_are_unique() {
        let mut keys: Vec<_> = KNOWN_APPS.iter().map(|a| a.key).collect();
        keys.sort();
        keys.dedup();
        assert_eq!(keys.len(), KNOWN_APPS.len());
        let mut bins: Vec<_> = all_binaries().map(|(b, _)| b).collect();
        let n = bins.len();
        bins.sort();
        bins.dedup();
        assert_eq!(bins.len(), n);
    }

    #[test]
    fn gui_matching_is_exact_after_normalization() {
        assert_eq!(match_gui_name("LM Studio").unwrap().key, "lm-studio");
        assert_eq!(match_gui_name("lm-studio").unwrap().key, "lm-studio");
        assert_eq!(match_gui_name("Claude").unwrap().key, "claude-desktop");
        assert!(match_gui_name("Claude Helper").is_none());
        assert!(match_gui_name("January Calendar").is_none());
        assert!(match_gui_name("").is_none());
    }

    #[test]
    fn appimage_names() {
        assert_eq!(
            match_appimage("LM-Studio-0.3.5-x64.AppImage").unwrap().key,
            "lm-studio"
        );
        assert_eq!(match_appimage("Jan_0.5.1.AppImage").unwrap().key, "jan");
        assert_eq!(match_appimage("Cursor-1.2.AppImage").unwrap().key, "cursor");
        assert!(match_appimage("SomethingElse-1.0.AppImage").is_none());
        assert!(match_appimage("jan.tar.gz").is_none());
    }
}
