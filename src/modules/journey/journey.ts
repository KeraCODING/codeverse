// Data Journey: follows one name (a variable, field, table or API key) through the project and
// classifies every place it appears, so you can see where data is born, changed, stored and sent.

export type Stage = "define" | "import" | "write" | "read" | "network" | "storage" | "render" | "test";
export interface Stop { file: string; line: number; text: string; stage: Stage }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function classify(line: string, name: string, file: string): Stage {
  const n = esc(name);
  const l = line.trim();
  if (/(\.|_)(test|spec)\.|(^|\/)tests?\//i.test(file)) return "test";
  if (new RegExp(`^(import|from|use|using|require|#include)\\b|require\\(|\\bimport\\b.*\\b${n}\\b`).test(l)) return "import";
  if (/\b(fetch|axios|requests|HttpClient|http\.(get|post)|XMLHttpRequest|WebSocket|invoke)\b/.test(l)) return "network";
  if (/\b(localStorage|sessionStorage|indexedDB|INSERT|UPDATE|SELECT|DELETE FROM|\.save\(|\.insert|\.update\(|writeFile|fs\.write|sqlite|db\.|prisma\.|\.query\()/i.test(l)) return "storage";
  if (new RegExp(`\\b(const|let|var|def|fn|func|class|interface|type|struct|enum|val|public|private|protected|static)\\b[^=(]*\\b${n}\\b`).test(l) || new RegExp(`^\\s*${n}\\s*:\\s*[\\w<\\[{]`).test(l)) return "define";
  if (/<[A-Za-z][^>]*>|\{\s*[\w.]+\s*\}|\bprint(ln)?\(|console\.log|render|innerHTML|textContent/.test(l) && !new RegExp(`\\b${n}\\s*=[^=]`).test(l)) return "render";
  if (new RegExp(`\\b${n}\\s*(=[^=>]|\\+=|-=|\\+\\+|--)|\\bset${n.charAt(0).toUpperCase()}${n.slice(1)}\\(|\\b${n}\\.(push|pop|splice|set|add|delete|append|insert|remove|clear)\\(`).test(l)) return "write";
  return "read";
}

export const ORDER: Stage[] = ["define", "import", "write", "read", "render", "storage", "network", "test"];

export function journey(hits: { path: string; line: number; text: string }[], name: string): { stops: Stop[]; files: { file: string; stages: Stage[]; count: number }[] } {
  const word = new RegExp(`(^|[^\\w$])${esc(name)}($|[^\\w$])`);
  const stops = hits.filter((h) => word.test(h.text)).map((h) => ({ file: h.path, line: h.line, text: h.text.trim().slice(0, 240), stage: classify(h.text, name, h.path) }));
  const byFile = new Map<string, Stop[]>();
  for (const s of stops) byFile.set(s.file, [...(byFile.get(s.file) ?? []), s]);
  const files = [...byFile].map(([file, list]) => ({ file, stages: ORDER.filter((st) => list.some((x) => x.stage === st)), count: list.length }));
  // Files where the data is born come first, then the order of the first stage each file reaches.
  files.sort((a, b) => ORDER.indexOf(a.stages[0]) - ORDER.indexOf(b.stages[0]) || b.count - a.count);
  return { stops, files };
}
