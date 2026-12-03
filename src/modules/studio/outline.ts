// Document outline (Ctrl+Shift+O, breadcrumbs): a fast, dependency-free symbol scan per language.
// Not a language server: it recognises declarations by their syntax, which covers classes,
// functions, methods, interfaces, types, structs, enums, headings and selectors.

export interface SymbolInfo { name: string; kind: "class" | "function" | "method" | "type" | "const" | "heading" | "section"; line: number; depth: number }

type Rule = [RegExp, SymbolInfo["kind"]];
const JS: Rule[] = [
  [/^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/, "class"],
  [/^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)/, "function"],
  [/^\s*(?:export\s+)?(?:interface|type|enum)\s+([A-Za-z_$][\w$]*)/, "type"],
  [/^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>/, "function"],
  [/^\s*(?:export\s+)?const\s+([A-Z][A-Z0-9_]+)\s*=/, "const"],
  [/^\s+(?:public\s+|private\s+|protected\s+|static\s+|async\s+|readonly\s+)*([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*(?::\s*[^{;]+)?\{\s*\}?\s*$/, "method"],
];
const RULES: Record<string, Rule[]> = {
  javascript: JS, jsx: JS, typescript: JS, tsx: JS,
  python: [[/^\s*class\s+([A-Za-z_]\w*)/, "class"], [/^\s*(?:async\s+)?def\s+([A-Za-z_]\w*)/, "function"]],
  rust: [
    [/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:struct|enum|union)\s+([A-Za-z_]\w*)/, "class"],
    [/^\s*(?:pub(?:\([^)]*\))?\s+)?trait\s+([A-Za-z_]\w*)/, "type"],
    [/^\s*impl(?:<[^>]*>)?\s+(?:[\w:<>, ]+\s+for\s+)?([A-Za-z_][\w:]*)/, "class"],
    [/^\s*(?:pub(?:\([^)]*\))?\s+)?(?:const\s+)?(?:async\s+)?(?:unsafe\s+)?fn\s+([A-Za-z_]\w*)/, "function"],
    [/^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+([A-Za-z_]\w*)/, "section"],
  ],
  go: [[/^\s*type\s+([A-Za-z_]\w*)\s+(?:struct|interface)/, "class"], [/^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_]\w*)/, "function"]],
  csharp: [
    [/^\s*(?:(?:public|private|protected|internal|static|sealed|abstract|partial)\s+)*(?:class|struct|record|interface|enum)\s+([A-Za-z_]\w*)/, "class"],
    [/^\s*(?:(?:public|private|protected|internal|static|virtual|override|async|abstract)\s+)+[\w<>[\],?]+\s+([A-Za-z_]\w*)\s*\(/, "method"],
  ],
  java: [
    [/^\s*(?:(?:public|private|protected|static|final|abstract)\s+)*(?:class|interface|enum|record)\s+([A-Za-z_]\w*)/, "class"],
    [/^\s*(?:(?:public|private|protected|static|final|synchronized)\s+)+[\w<>[\],?]+\s+([A-Za-z_]\w*)\s*\(/, "method"],
  ],
  cpp: [
    [/^\s*(?:class|struct|namespace|enum(?:\s+class)?)\s+([A-Za-z_]\w*)\s*(?:[:{]|$)/, "class"],
    [/^[A-Za-z_][\w:<>*&\s]*?\s+\**&?([A-Za-z_][\w:~]*)\s*\([^;]*\)\s*(?:const\s*)?(?:\{.*)?$/, "function"],
  ],
  php: [[/^\s*(?:abstract\s+|final\s+)?class\s+([A-Za-z_]\w*)/, "class"], [/^\s*(?:public\s+|private\s+|protected\s+|static\s+)*function\s+([A-Za-z_]\w*)/, "function"]],
  css: [[/^\s*([^{}@\s][^{}]*?)\s*\{\s*$/, "section"], [/^\s*(@media[^{]*)\{/, "section"]],
  sql: [[/^\s*create\s+(?:or\s+replace\s+)?(?:table|view|index|function|procedure)\s+(?:if\s+not\s+exists\s+)?([\w."]+)/i, "type"]],
  yaml: [[/^([A-Za-z_][\w-]*):/, "section"]],
  toml: [[/^\[+([^\]]+)\]+/, "section"]],
};
const KEYWORDS = new Set(["if", "for", "while", "switch", "catch", "return", "else", "do", "try", "with", "function", "sizeof"]);

export function outline(text: string, lang: string): SymbolInfo[] {
  const lines = text.split(/\r?\n/);
  if (lang === "markdown") {
    let fence = false;
    return lines.flatMap((l, i) => {
      if (/^\s*(```|~~~)/.test(l)) fence = !fence;
      const m = !fence && l.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
      return m ? [{ name: m[2], kind: "heading" as const, line: i + 1, depth: m[1].length - 1 }] : [];
    });
  }
  const rules = RULES[lang];
  if (!rules) return [];
  const out: SymbolInfo[] = [];
  let inBlock = false;
  for (let i = 0; i < lines.length && out.length < 2000; i++) {
    const l = lines[i];
    if (inBlock) { if (l.includes("*/")) inBlock = false; continue; }
    if (/^\s*\/\*/.test(l) && !l.includes("*/")) { inBlock = true; continue; }
    if (/^\s*(\/\/|#(?!\[)|--|\*)/.test(l) && lang !== "css" && lang !== "toml") continue;
    for (const [re, kind] of rules) {
      const m = l.match(re);
      if (m && m[1] && !KEYWORDS.has(m[1])) {
        const indent = (l.match(/^\s*/)?.[0] ?? "").replace(/\t/g, "    ").length;
        out.push({ name: m[1].trim().slice(0, 80), kind, line: i + 1, depth: Math.min(6, Math.ceil(indent / 4)) });
        break;
      }
    }
  }
  return out;
}

/** Innermost symbol that contains the given line (by position and depth): used by the breadcrumbs. */
export function symbolPath(symbols: SymbolInfo[], line: number): SymbolInfo[] {
  const path: SymbolInfo[] = [];
  for (const s of symbols) {
    if (s.line > line) break;
    while (path.length && path[path.length - 1].depth >= s.depth) path.pop();
    path.push(s);
  }
  return path;
}

/** VS Code-like fuzzy score: every query character must appear in order. Higher is better; -1 = no match. */
export function fuzzyScore(query: string, target: string): number {
  const q = query.toLowerCase().replace(/\s+/g, "");
  if (!q) return 0;
  const t = target.toLowerCase();
  let score = 0, ti = 0, prev = -2;
  const base = t.lastIndexOf("/") + 1;
  for (const ch of q) {
    const at = t.indexOf(ch, ti);
    if (at < 0) return -1;
    score += at === prev + 1 ? 5 : 1; // consecutive characters
    if (at >= base) score += 2; // inside the file name
    if (at === 0 || "/._-".includes(t[at - 1] ?? "")) score += 3; // word start
    prev = at;
    ti = at + 1;
  }
  if (t.slice(base).startsWith(q)) score += 10;
  return score - t.length / 100;
}
