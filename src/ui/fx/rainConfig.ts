// Ghost Code Rain — pure configuration and math (no DOM), so it can be unit-tested.
import type { WorkMode } from "../../core/settings/schema";

export const RAIN_COLORS = ["purple", "blue", "cyan", "accent", "custom"] as const;
export type RainColor = (typeof RAIN_COLORS)[number];
export const RAIN_STYLES = ["code", "project", "glyphs", "binary", "static"] as const;
export type RainStyle = (typeof RAIN_STYLES)[number];

/** Real fragments from several languages; drawn vertically, one character per cell. */
export const CODE_TOKENS: readonly string[] = [
  "<div>", "</>", "const x = 0;", "=> {}", "fn main() {", "let mut v", "impl Ghost", "def run():",
  "import os", "#include <io>", "std::vector", "SELECT *", "FROM users", "WHERE id=1", "async/await",
  "{ ...props }", "useState()", ".grid {", "display:flex", "0x1F", "return;", "for (;;)", "while true:",
  "match x {", "pub struct", "class Node", "lambda x:", "console.log", "git commit", "npm run",
  "cargo build", "print()", "if err != nil", "func()", "&&", "||", "!==", "::", "->", "#[derive]",
];
const GLYPHS = "<>/{}[]();=+-*&|!#$%^~:?.,'\"`_\\@";

/** Synthetic fragments per stack for project-aware rain (never the project's own source). */
export const STACK_TOKENS: Record<string, string[]> = {
  node: ["const", "=>", "await", "import", "export", "{ }", "npm run", "require()", "JSON.parse"],
  tauri: ["invoke()", "#[tauri::command]", "tauri build", "Window", "emit()"],
  electron: ["BrowserWindow", "ipcMain", "app.whenReady()", "preload.js"],
  rust: ["fn", "let mut", "impl", "match", "Option<T>", "Result<T, E>", "&str", "cargo", "pub struct", "#[derive]"],
  python: ["def", "import", "self", "lambda", "async def", "print()", "__init__", "pip", "with open()"],
  dotnet: ["public class", "async Task", "var", "namespace", "LINQ", "=> {}", "Console.WriteLine"],
  cmake: ["#include", "std::", "template<>", "int main()", "nullptr", "auto&", "cmake --build"],
  go: ["func", "go func()", "chan", ":=", "defer", "err != nil", "package main"],
  flutter: ["Widget build()", "setState", "StatelessWidget", "final", "Future<void>"],
  gradle: ["fun", "val", "class", "@Override", "public static void", "gradlew"],
  maven: ["public class", "@Test", "import java.util", "mvn package"],
  make: ["$(CC)", ".PHONY", "all:", "-O2", "make"],
};
let projectStacks: string[] = [];
/** Set by the Code Studio when a project is opened (only its detected stack names). */
export function setProjectStacks(stacks: string[]) {
  projectStacks = stacks;
}

export function sourceFor(style: RainStyle): string[] {
  if (style === "project") {
    const t = projectStacks.flatMap((s) => STACK_TOKENS[s] ?? []);
    return t.length ? t : [...CODE_TOKENS];
  }
  if (style === "static") return [...CODE_TOKENS];
  if (style === "binary") return ["0", "1", "01", "10", "0110", "1001"];
  if (style === "glyphs") return GLYPHS.split("");
  return [...CODE_TOKENS];
}

/** RGB triples: [trail colour, head colour]. Light themes use deeper tones. */
export function paletteFor(color: RainColor, light: boolean, accent?: string, custom?: string): [string, string] {
  switch (color) {
    case "custom":
      return [custom && /^#[0-9a-f]{6}$/i.test(custom) ? custom : "#8b5cf6", light ? "#1d1830" : "#f3ecff"];
    case "blue":
      return light ? ["#2f5fd0", "#173a8a"] : ["#4f8dff", "#b9d6ff"];
    case "cyan":
      return light ? ["#0f8aa0", "#075866"] : ["#3cc7df", "#b6f3fc"];
    case "accent":
      return [accent || (light ? "#6d3fe0" : "#a78bfa"), light ? "#2a1470" : "#ddd0ff"];
    default:
      return light ? ["#6d3fe0", "#2a1470"] : ["#7c4dff", "#cdb8ff"];
  }
}

/** Modules that stay visually clean (editors, forms, detailed working areas). */
const QUIET = new Set([
  "studio", "utilities", "docsvault", "blackbox", "statematrix", "contracts", "journey", "upgrades", "agents", "themes", "codelab", "notes", "library", "dbstudio", "apistudio", "archbuilder", "settings", "workspace", "projects",
  "compare", "explain", "errors", "company", "incidents", "codereading", "breakcode", "whatif", "lessons",
]);
/** Showcase screens where the effect is fully visible. */
const FEATURED = new Set(["dashboard", "aicenter", "roadmap", "galaxy", "knowledge", "progress", "languages", "fields", "frameworks"]);
const MODE_FACTOR: Record<WorkMode, number> = { all: 1, learn: 1, build: 0.55, analyze: 0.8 };

/** 0 = hidden, 1 = full. Combines the module and the work mode. */
export function intensityFor(moduleId: string, mode: WorkMode): number {
  if (QUIET.has(moduleId)) return 0;
  const base = FEATURED.has(moduleId) ? 1 : 0.55;
  return Math.round(base * MODE_FACTOR[mode] * 100) / 100;
}

/** Column width in CSS px for a density 1..10 (higher density = narrower columns). */
export function columnWidth(density: number): number {
  const d = Math.min(10, Math.max(1, density));
  return Math.round(44 - d * 3.2); // 41 px … 12 px
}

export function columnCount(width: number, density: number): number {
  return Math.max(1, Math.min(240, Math.floor(width / columnWidth(density))));
}

/** Pixels per second for a speed 1..10, per depth layer (far layer moves slower: parallax). */
export function pxPerSecond(speed: number, layer: 0 | 1): number {
  const s = Math.min(10, Math.max(1, speed));
  return (18 + s * 14) * (layer === 0 ? 0.55 : 1);
}

/** Frame budget: fewer frames for lower motion levels; reduced/none draw a single static frame. */
export function fpsFor(motion: "full" | "balanced" | "reduced" | "none"): number {
  return motion === "full" ? 50 : motion === "balanced" ? 30 : 0;
}
