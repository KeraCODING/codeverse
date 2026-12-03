import type { WorkMode } from "../core/settings/schema";
import type { ModuleDef } from "./modules";

/**
 * Which modules each work mode shows in the sidebar. A module can belong to several modes.
 * Modes only filter navigation: every module stays reachable by URL, search and Ctrl+K.
 * The "system" group (settings, diagnostics) is visible in every mode.
 */
export const MODE_MODULES: Record<Exclude<WorkMode, "all">, readonly string[]> = {
  learn: [
    "dashboard", "progress", "roadmap",
    "lessons", "languages", "fields", "frameworks", "interactive", "visual", "flashcards", "cheatsheets", "security",
    "algoviz", "animations", "compiler", "browser", "knowledge", "galaxy", "mathphys",
    "codereading", "breakcode", "whatif", "company", "notes", "netsim", "docsvault",
  ],
  build: [
    "dashboard", "studio", "factory", "devtools", "utilities", "codelab", "projects", "dbstudio", "apistudio", "archbuilder", "git", "gitviz",
    "aicenter", "agents", "observatory", "upgrades", "docsvault", "library", "notes", "workspace", "timeline",
  ],
  analyze: [
    "dashboard", "aicenter", "observatory", "ghostlab", "craft", "contracts", "journey", "upgrades", "netsim", "timeline", "explain", "errors", "compare", "search", "archviz", "incidents", "knowledge", "progress",
  ],
};

export function inMode(m: ModuleDef, mode: WorkMode): boolean {
  if (mode === "all" || m.group === "system") return true;
  return MODE_MODULES[mode].includes(m.id);
}
