# GhostCoder ecosystem audit and integration matrix

Date: 2026-12-03 · GhostCoder 0.6.0 · Scope: every repository of `KeraCODING` except **COSMOS**, which is excluded
and was not opened, cloned or used (its folder inside Software-Library was skipped as well).

Every capability below was checked in the source code, not taken from a README.

## 1. Repositories

| Repository | Purpose | Stack | Size (own code) | Verified state |
|---|---|---|---|---|
| **codeverse** (destination, = GhostCoder) | Offline programming learning environment | Tauri 2, React 19, TS, SQLite plugin, Pyodide, sql.js | ~53 lines Rust before 0.6.0, large TS app | 43 modules, 383 tests passing; Rust shell had no shell/FS access by design |
| **ai-hub** 0.2.0 | Finds, lists and launches AI tools on the machine | Tauri 2, React 19, sqlx/SQLite, sysinfo, winreg | 3.5k Rust, 2.1k TS | Detection, launch, system monitor, activity log, settings: **real**. Agents, providers, workspaces, processes, terminal sessions, orchestration runs: **DB tables + list commands only, no behaviour** |
| **ubi-studio** 1.0.0 | Idea → AI code → build → fix → installer → GitHub | Tauri 2, React 18, ureq, zip, Win DPAPI | 4.1k Rust, 1.8k TS | Provider adapters (OpenAI-compatible, Anthropic, Gemini, Ollama), DPAPI key storage, build-system detection + streamed builds with cancel, artifact scan, 20+ tool checks with winget install, GitHub repo/push/release: **real**, Windows-focused |
| **Software-Library** | Archive of installers and sources | — | — | Contains GhostPact AI (single-file web build, **no source**), 8 small HTML/JS practice pages |
| **COSMOS** | — | — | — | **Excluded by the owner. Not inspected.** |

Licenses: none of the repositories has a LICENSE file. All are owned by the same author, so code was ported
with an attribution header (`Ported from KeraCODING/ai-hub 0.2.0`) on every ported file. The source repositories
were only read; nothing in them was changed.

## 2. Integration matrix

Legend: ✅ already in GhostCoder · 🔁 integrated in 0.6.0 · 🟡 available, needs adaptation · ◐ partial · 🆕 new development · ⛔ not suitable

### AI management (source: ai-hub, ubi-studio)

| Capability | Where it exists | Status in GhostCoder |
|---|---|---|
| AI desktop app detection (Start Menu incl. Store/MSIX, registry versions; Linux `.desktop`, Flatpak, Snap, AppImage) | ai-hub `detection/windows.rs`, `linux.rs` | 🔁 ported (`src-tauri/src/aicenter/detection`) |
| CLI agent detection (PATH, npm globals: Claude Code, Codex CLI, Gemini CLI, Aider, …) | ai-hub `detection/paths.rs`, `known.rs` | 🔁 ported |
| WSL distro detection + tools inside WSL | ai-hub `detection/wsl.rs` | 🔁 ported |
| Local runtime detection (Ollama, llama.cpp, LocalAI, vLLM, Open WebUI) | ai-hub `known.rs` | 🔁 ported |
| Launching apps / CLI agents in a terminal, argv only, no shell strings | ai-hub `applications/launch.rs` | 🔁 ported; hardened: launch only **by id of the last scan** |
| CPU / RAM / OS monitoring | ai-hub `system/mod.rs` (sysinfo) | 🔁 ported, polled every 2 s only while the window is visible |
| Favourites | ai-hub (SQLite) | 🔁 re-implemented on local storage |
| Ollama status, model list, download with progress + cancel, delete | ubi-studio `ai/adapters.rs` (Rust/ureq) | 🔁 re-implemented in TS over the existing Tauri HTTP plugin (no new Rust deps) |
| Hardware-based model recommendations | — | 🆕 implemented (RAM-based, small models only) |
| Model role assignment (planner, architect, researcher, coder, reviewer, debugger, tester, refactor, docs, build) | ubi-studio (4 roles) | ◐ assignment UI + storage done; agents do not execute yet |
| Provider adapters (OpenAI-compatible, Anthropic, Gemini), connection test, fallback order, cost limits | ubi-studio `ai/mod.rs`, `adapters.rs` | 🟡 next phase |
| Secure API key storage | ubi-studio `secure.rs` (Windows DPAPI only) | 🟡 next phase — needs a cross-platform credential store (keyring) |
| Agent orchestration, execution log, approvals | ubi-studio `ai/orchestrator.rs` (fixed stacks); ai-hub (tables only) | 🆕 planned (Ghost Agent Observatory) |
| Integrated AI terminal | ai-hub (table only) | 🆕 planned — needs a PTY backend |
| Activity / audit log | ai-hub `activity` | ✅ GhostCoder already records activity (privacy switch) |

### Project Factory (source: ubi-studio)

| Capability | Where it exists | Status |
|---|---|---|
| Build-system detection (npm/pnpm/yarn/bun, Tauri, Electron, Rust, CMake, Meson, Make, Zig, MSBuild, .NET, Flutter, Dart, Go, PyInstaller, Maven, Gradle, Android) | ubi-studio `build_engine.rs::detect` | 🟡 next phase |
| Streamed build with cancel and artifact scan (.exe/.msi/.apk) | ubi-studio `build_engine.rs` | 🟡 next phase — must run behind explicit user approval |
| Toolchain checks + winget install | ubi-studio `tools.rs` | 🟡 next phase (install needs per-tool consent) |
| Git URL / ZIP / folder import | ubi-studio `source.rs`, `workspace.rs` | 🟡 next phase (needs a folder-scoped FS permission model) |
| Idea → plan → code → build → AI fix loop | ubi-studio `ai/mod.rs`, `orchestrator.rs` | 🟡 next phase, depends on providers + build engine |
| GitHub repo / push / release | ubi-studio `github.rs` | 🟡 next phase, publish only after explicit approval |
| Installer to Programs + shortcuts | ubi-studio `installer.rs` | ⛔ for GhostCoder: installing arbitrary apps system-wide is outside a learning/dev tool's safe scope; packaging stays |

### Already in GhostCoder (kept, not duplicated)

Lessons, handbooks (33 languages), roadmaps, Code Lab (JS/TS/Python/SQL/HTML), command palette, search, explanation,
error translator, algorithm visualizer, compiler and browser internals, architecture visualizer and builder,
DB Studio (query plans, ERD, DDL, migrations-lite), API Studio (HTTP, GraphQL, WebSocket), incident and company
simulators, Git academy and visualizer, flashcards, notes, snippet library, team workspace, diagnostics.
These map onto many items of section 9 of the brief (e.g. "SQL Query Plan Visualizer", "WebSocket Playground",
"Architecture Patterns Lab", "Snippet Vault"), so they were **not** rebuilt.

### Other sources

| Item | Status |
|---|---|
| GhostPact AI (multi-agent web app) | ⛔ no source code available — only a bundled HTML build; ideas (parent agent splitting tasks, agent store) feed the planned orchestration design |
| Practice pages | ⛔ small exercises, nothing to integrate |

## 3. What 0.6.0 delivers

| Area | State |
|---|---|
| **AI Control Center** module (overview, AI tools, local models, agent roles) | ✅ implemented · Rust part compiled and tested on Linux (22 tests); Windows build verified by CI |
| **Cyber UI** skin (default for new installs), Ghost violet accent for all themes | ✅ implemented; existing users keep their theme |
| **Motion system**: Full / Balanced / Reduced / No animations, OS reduced-motion respected, spring easing, page/dialog/tab/mode transitions using transform+opacity only | ✅ implemented; remembered in settings |
| **Work modes**: All / Learn / Build / Analyze sidebar switcher (animated) | ✅ implemented; modules stay reachable from search and Ctrl+K |
| **Developer Tools** center (VS, VS Code, PowerShell 7/5.1, CMD, Windows Terminal, WSL + Kali) with validated folder/solution launch | ✅ implemented · ◐ embedded terminal tabs planned (needs a PTY backend) |
| **Ghost Code Rain** animated background + settings | ✅ implemented |
| **Interactive motion** (spotlight, tilt, reveals, direction-aware transitions, scroll memory, foldable nav) | ✅ implemented |
| Four languages for every new string (AZ, EN, TR, RU) | ✅ test-enforced |
| Brand identity and icons | ✅ (0.5.1) |

## 4. Not done yet (honest list)

Planned, in this order, each as its own release that keeps the app buildable:

1. **Providers + secure keys** — OpenAI-compatible / Anthropic / Gemini adapters, OS credential store, consent dialog before any source code leaves the machine.
2. **Project Factory** — build detection, approved builds with live logs and cancel, artifact list, error analysis.
3. **Agent orchestration + Ghost Agent Observatory** — role-based runs, approvals, trace of files/tools/results.
4. **Workspace** — tabs, split views, resizable/dockable panels, right context panel, workspace restore.
5. **Signature systems** — GhostProof (first: dead buttons, missing translations, failing tests), Ghost Laws, State Matrix, Contract Radar, Data Journey, Network Simulation, Upgrade Theater, Blackbox, Knowledge Transfer, Decision Lab.
6. **Plugin system** with explicit permissions, **backups/restore**, **update mechanism**.

Not possible in the current environment: building or running the macOS bundle (no macOS runner configured), and
verifying the Windows taskbar/Start-menu icon by eye (requires installing on a Windows machine).

## Update for 1.0.0

Implemented since 0.6.0: embedded terminal tabs, API providers with keys in the OS credential store, Project Factory builds, split-view editor, Ghost Pulse, Mini HUD, Theme Creator, GhostProof, Ghost Laws, Visual Timeline, Living Dashboard widgets, Reverse Engineering Studio, backups, update check.
Still open: agent execution/orchestration, Agent Observatory, State Matrix, Contract Radar, Data Journey, Network Simulator, Upgrade Theater, Blackbox recorder, workspace presets, shortcut editor.
