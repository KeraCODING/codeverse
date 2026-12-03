// Ghost Theme Creator engine: custom themes are sets of CSS variables applied over the base theme.
export interface ThemeVars { bg: string; sidebar: string; card: string; text: string; text2: string; accent: string; accent2: string; border: string; editorBg: string; glow: number; glass: number; radius: number; borderGlow: number }
export interface CustomTheme { id: string; name: string; base: "dark" | "light"; vars: ThemeVars; builtin?: boolean }

const dark = (o: Partial<ThemeVars>): ThemeVars => ({ bg: "#07060d", sidebar: "#0a0913", card: "#0f0d1a", text: "#ece8f8", text2: "#b0a9c8", accent: "#a78bfa", accent2: "#5aa0ff", border: "#251f3d", editorBg: "#0b0915", glow: 35, glass: 82, radius: 10, borderGlow: 14, ...o });
export const PRESETS: CustomTheme[] = [
  { id: "cyber-purple", name: "Ghost Cyber Purple", base: "dark", builtin: true, vars: dark({}) },
  { id: "electric-blue", name: "Ghost Electric Blue", base: "dark", builtin: true, vars: dark({ bg: "#050810", sidebar: "#070b16", card: "#0b1120", accent: "#5aa0ff", accent2: "#56d4e8", border: "#1b2a45", editorBg: "#070c18" }) },
  { id: "neon-violet", name: "Ghost Neon Violet", base: "dark", builtin: true, vars: dark({ accent: "#c084fc", accent2: "#f472b6", glow: 55, borderGlow: 26 }) },
  { id: "dark-glass", name: "Ghost Dark Glass", base: "dark", builtin: true, vars: dark({ card: "#14121f", glass: 60, radius: 14, glow: 25 }) },
  { id: "minimal", name: "Ghost Minimal", base: "dark", builtin: true, vars: dark({ bg: "#0c0c0f", sidebar: "#0e0e12", card: "#131317", border: "#26262d", accent: "#9b8cf0", accent2: "#8ab4f8", glow: 0, borderGlow: 6, radius: 8 }) },
  { id: "light-pro", name: "Ghost Light Professional", base: "light", builtin: true, vars: { bg: "#f6f5fb", sidebar: "#efedf7", card: "#ffffff", text: "#1d1830", text2: "#4b4566", accent: "#6d3fe0", accent2: "#2f6fe0", border: "#dcd8ea", editorBg: "#fbfaff", glow: 0, glass: 100, radius: 10, borderGlow: 0 } },
];

const HEX = /^#[0-9a-f]{6}$/i;
/** Validates an imported theme; returns null when it is not usable. */
export function sanitizeTheme(v: unknown): CustomTheme | null {
  if (!v || typeof v !== "object") return null;
  const t = v as Partial<CustomTheme>;
  const vars = t.vars as Partial<ThemeVars> | undefined;
  if (!vars || typeof t.name !== "string") return null;
  const colors = ["bg", "sidebar", "card", "text", "text2", "accent", "accent2", "border", "editorBg"] as const;
  if (!colors.every((k) => typeof vars[k] === "string" && HEX.test(vars[k] as string))) return null;
  const num = (x: unknown, lo: number, hi: number, d: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);
  return {
    id: `u${Date.now().toString(36)}`,
    name: t.name.slice(0, 60),
    base: t.base === "light" ? "light" : "dark",
    vars: { ...(vars as ThemeVars), glow: num(vars.glow, 0, 100, 30), glass: num(vars.glass, 30, 100, 85), radius: num(vars.radius, 0, 24, 10), borderGlow: num(vars.borderGlow, 0, 60, 14) },
  };
}

const hexA = (hex: string, a: number) => `rgb(${parseInt(hex.slice(1, 3), 16)} ${parseInt(hex.slice(3, 5), 16)} ${parseInt(hex.slice(5, 7), 16)} / ${a})`;

export function cssVars(t: CustomTheme): Record<string, string> {
  const v = t.vars;
  return {
    "--bg": v.bg, "--sidebar": v.sidebar, "--card": v.card, "--bg-2": hexA(v.text, t.base === "dark" ? 0.04 : 0.04), "--text": v.text, "--text-2": v.text2, "--muted": v.text2,
    "--accent": v.accent, "--accent-2": v.accent2, "--border": v.border, "--editor-bg": v.editorBg, "--radius": `${v.radius}px`,
    "--glow": hexA(v.accent, v.glow / 100), "--line": hexA(v.accent, v.borderGlow / 100), "--line-strong": hexA(v.accent, Math.min(1, (v.borderGlow * 2.2) / 100)),
    "--glass-alpha": String(v.glass / 100), "--on-accent": t.base === "dark" ? "#0b0716" : "#ffffff",
  };
}

const ACTIVE = "gc.theme.active";
const LIST = "gc.theme.list";
let applied: string[] = [];

export function loadThemes(): CustomTheme[] {
  try {
    const v = JSON.parse(localStorage.getItem(LIST) ?? "[]") as unknown[];
    return Array.isArray(v) ? v.map(sanitizeTheme).filter((x): x is CustomTheme => !!x).map((x, i) => ({ ...x, id: (v[i] as CustomTheme).id ?? x.id })) : [];
  } catch {
    return [];
  }
}
export function saveThemes(list: CustomTheme[]) {
  try { localStorage.setItem(LIST, JSON.stringify(list.filter((x) => !x.builtin))); } catch { /* blocked */ }
}
export const activeThemeId = () => { try { return localStorage.getItem(ACTIVE); } catch { return null; } };
export function setActiveTheme(id: string | null) {
  try { if (id) localStorage.setItem(ACTIVE, id); else localStorage.removeItem(ACTIVE); } catch { /* blocked */ }
  applyActiveTheme();
}
export function findTheme(id: string | null): CustomTheme | null {
  if (!id) return null;
  return PRESETS.find((p) => p.id === id) ?? loadThemes().find((t) => t.id === id) ?? null;
}
/** Applies a theme (or clears the custom one). Called on start-up and after settings change. */
export function applyTheme(t: CustomTheme | null) {
  const root = document.documentElement;
  for (const k of applied) root.style.removeProperty(k);
  applied = [];
  if (!t) return void delete root.dataset.custom;
  const vars = cssVars(t);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  applied = Object.keys(vars);
  root.dataset.custom = t.base;
  root.dataset.theme = t.base;
}
export const applyActiveTheme = () => applyTheme(findTheme(activeThemeId()));
