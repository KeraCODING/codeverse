// Central, user-editable keyboard shortcuts. Combos are matched by physical key (KeyboardEvent.code),
// so they work the same on Azerbaijani, Turkish, Russian and English layouts.
import { useSyncExternalStore } from "react";

export type Scope = "global" | "studio";
export interface ShortcutDef { id: string; combo: string; scope: Scope }

export const SHORTCUTS: ShortcutDef[] = [
  { id: "palette", combo: "Ctrl+K", scope: "global" },
  { id: "mentor", combo: "Ctrl+J", scope: "global" },
  { id: "sidebar", combo: "Ctrl+B", scope: "global" },
  { id: "favorite", combo: "Alt+S", scope: "global" },
  { id: "notifications", combo: "Alt+N", scope: "global" },
  { id: "theme", combo: "Alt+T", scope: "global" },
  { id: "home", combo: "Alt+H", scope: "global" },
  { id: "quickOpen", combo: "Ctrl+P", scope: "studio" },
  { id: "commands", combo: "Ctrl+Shift+P", scope: "studio" },
  { id: "saveAll", combo: "Ctrl+Shift+S", scope: "studio" },
  { id: "terminal", combo: "Ctrl+`", scope: "studio" },
  { id: "search", combo: "Ctrl+Shift+F", scope: "studio" },
  { id: "explorer", combo: "Ctrl+Shift+E", scope: "studio" },
  { id: "outline", combo: "Ctrl+Shift+O", scope: "studio" },
  { id: "split", combo: "Ctrl+\\", scope: "studio" },
  { id: "closeTab", combo: "Ctrl+W", scope: "studio" },
  { id: "nextTab", combo: "Ctrl+Tab", scope: "studio" },
  { id: "prevTab", combo: "Ctrl+Shift+Tab", scope: "studio" },
  { id: "format", combo: "Shift+Alt+F", scope: "studio" },
  { id: "wrap", combo: "Alt+Z", scope: "studio" },
  { id: "minimap", combo: "Ctrl+Shift+M", scope: "studio" },
  { id: "zoomIn", combo: "Ctrl+=", scope: "studio" },
  { id: "zoomOut", combo: "Ctrl+-", scope: "studio" },
  { id: "zoomReset", combo: "Ctrl+0", scope: "studio" },
];

/** Editor keys handled inside the code editor itself; shown for reference, not editable. */
export const FIXED_EDITOR_KEYS: [string, string][] = [
  ["Ctrl+S", "studio.key.save"], ["Ctrl+F", "studio.key.find"], ["Ctrl+H", "studio.key.replace"], ["Ctrl+G", "studio.key.goto"],
  ["Ctrl+/", "studio.key.comment"], ["Ctrl+D", "studio.key.nextMatch"], ["Alt+Click", "studio.key.multi"], ["Alt+↑/↓", "studio.key.moveLine"],
  ["Ctrl+Shift+[", "studio.key.fold"], ["Ctrl+Shift+]", "studio.key.unfold"], ["Ctrl+Z / Ctrl+Y", "studio.key.undo"],
];

const KEY = "gc.shortcuts";
const subs = new Set<() => void>();
let overrides: Record<string, string> = load();

function load(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    if (!v || typeof v !== "object") return {};
    const out: Record<string, string> = {};
    for (const [k, c] of Object.entries(v as Record<string, unknown>)) {
      if (SHORTCUTS.some((s) => s.id === k) && typeof c === "string" && (c === "" || normalizeCombo(c))) out[k] = c;
    }
    return out;
  } catch {
    return {};
  }
}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(overrides));
  } catch {
    /* storage blocked: keeps working for this session */
  }
  subs.forEach((f) => f());
}

const CODE_NAMES: Record<string, string> = {
  Backquote: "`", Backslash: "\\", Equal: "=", Minus: "-", Slash: "/", Comma: ",", Period: ".", Semicolon: ";", Quote: "'",
  BracketLeft: "[", BracketRight: "]", Space: "Space", Tab: "Tab", Enter: "Enter", Escape: "Esc", Backspace: "Backspace", Delete: "Delete",
  ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right", Home: "Home", End: "End", PageUp: "PageUp", PageDown: "PageDown",
  NumpadAdd: "=", NumpadSubtract: "-",
};

/** Name of the physical key, or null for a bare modifier. */
export function keyName(code: string): string | null {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return code.slice(6);
  if (/^F\d{1,2}$/.test(code)) return code;
  return CODE_NAMES[code] ?? null;
}

export function comboFromEvent(e: Pick<KeyboardEvent, "code" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey">): string | null {
  const k = keyName(e.code);
  if (!k) return null;
  return [e.ctrlKey || e.metaKey ? "Ctrl" : "", e.shiftKey ? "Shift" : "", e.altKey ? "Alt" : "", k].filter(Boolean).join("+");
}

/** Canonical form ("shift+ctrl+p" → "Ctrl+Shift+P"); null when it is not a valid combo. */
export function normalizeCombo(c: string): string | null {
  const parts = c.split("+").map((x) => x.trim()).filter(Boolean);
  if (c.endsWith("++")) parts.push("+");
  const key = parts.pop();
  if (!key) return null;
  const mods = new Set(parts.map((m) => m.toLowerCase()));
  for (const m of mods) if (!["ctrl", "cmd", "shift", "alt"].includes(m)) return null;
  const k = key.length === 1 ? key.toUpperCase() : key;
  const valid = /^[A-Z0-9]$/.test(k) || /^F\d{1,2}$/.test(k) || Object.values(CODE_NAMES).includes(k);
  if (!valid) return null;
  return [mods.has("ctrl") || mods.has("cmd") ? "Ctrl" : "", mods.has("shift") ? "Shift" : "", mods.has("alt") ? "Alt" : "", k].filter(Boolean).join("+");
}

export function comboOf(id: string): string {
  const d = SHORTCUTS.find((s) => s.id === id);
  if (!d) return "";
  return id in overrides ? overrides[id] : d.combo;
}

export function matches(e: KeyboardEvent, id: string): boolean {
  const want = comboOf(id);
  if (!want) return false;
  return comboFromEvent(e) === normalizeCombo(want);
}

/** Other shortcuts in a colliding scope that already use this combo. */
export function conflicts(id: string, combo: string): string[] {
  const me = SHORTCUTS.find((s) => s.id === id);
  const n = normalizeCombo(combo);
  if (!me || !n) return [];
  return SHORTCUTS.filter((s) => s.id !== id && (s.scope === "global" || me.scope === "global" || s.scope === me.scope) && normalizeCombo(comboOf(s.id)) === n).map((s) => s.id);
}

export function setCombo(id: string, combo: string) {
  const d = SHORTCUTS.find((s) => s.id === id);
  if (!d) return;
  if (combo === d.combo) delete overrides[id];
  else overrides = { ...overrides, [id]: combo };
  persist();
}
export function resetShortcuts() {
  overrides = {};
  persist();
}

let version = 0;
subs.add(() => void version++);
export function useShortcuts(): number {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => version, () => version);
}
