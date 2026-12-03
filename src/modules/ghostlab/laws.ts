// Ghost Laws: project rules checked against real files.
export interface Law { id: string; name: string; pattern: string; ext: string; mustExist?: boolean; enabled: boolean; builtin?: boolean; maxLines?: number }
export interface Violation { law: string; file: string; line: number; text: string }

export const DEFAULT_LAWS: Law[] = [
  { id: "secrets", name: "secrets", pattern: "(api[_-]?key|secret|password|token)\\s*[:=]\\s*[\"'][^\"'\\s]{12,}[\"']", ext: "", enabled: true, builtin: true },
  { id: "console", name: "console", pattern: "console\\.(log|debug)\\(", ext: ".js,.jsx,.ts,.tsx", enabled: true, builtin: true },
  { id: "debugger", name: "debugger", pattern: "\\bdebugger\\s*;", ext: ".js,.jsx,.ts,.tsx", enabled: true, builtin: true },
  { id: "todo", name: "todo", pattern: "\\b(TODO|FIXME|HACK)\\b", ext: "", enabled: false, builtin: true },
  { id: "bigfile", name: "bigfile", pattern: "", ext: "", enabled: true, builtin: true, maxLines: 800 },
  { id: "tests", name: "tests", pattern: "(^|/)(tests?|__tests__|spec)/|\\.(test|spec)\\.|_test\\.(go|py)$|test_.*\\.py$", ext: "", mustExist: true, enabled: true, builtin: true },
];

const extOk = (law: Law, path: string) => !law.ext.trim() || law.ext.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean).some((e) => path.toLowerCase().endsWith(e));

export function checkLaws(laws: Law[], files: { path: string; text: string }[]): Violation[] {
  const out: Violation[] = [];
  for (const law of laws) {
    const label = law.builtin ? law.id : law.name;
    if (law.maxLines) {
      for (const f of files) {
        const n = f.text.split("\n").length;
        if (extOk(law, f.path) && n > law.maxLines) out.push({ law: label, file: f.path, line: 0, text: `${n} lines > ${law.maxLines}` });
      }
      continue;
    }
    let re: RegExp;
    try {
      re = new RegExp(law.pattern, "i");
    } catch {
      continue;
    }
    if (law.mustExist) {
      // The rule is satisfied when at least one file path matches.
      if (!files.some((f) => re.test(f.path))) out.push({ law: label, file: "(project)", line: 0, text: "no matching file found" });
      continue;
    }
    for (const f of files) {
      if (!extOk(law, f.path)) continue;
      const lines = f.text.split("\n");
      for (let i = 0; i < lines.length && out.length < 2000; i++) if (re.test(lines[i])) out.push({ law: label, file: f.path, line: i + 1, text: lines[i].trim().slice(0, 140) });
    }
  }
  return out;
}
