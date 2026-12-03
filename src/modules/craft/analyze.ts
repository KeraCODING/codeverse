// Study report for a project folder the user owns or may examine (Deep mode, source available).
// Pure function over real files: languages, size, dependencies, technologies, entry points.
export interface FileInfo { path: string; size: number; text?: string }
export interface Finding { what: string; evidence: string; confidence: "high" | "medium" | "low" }
export interface StudyReport { files: number; bytes: number; lines: number; languages: { lang: string; files: number; lines: number }[]; dependencies: { source: string; names: string[] }[]; findings: Finding[]; entryPoints: string[] }

const LANG: Record<string, string> = { ts: "TypeScript", tsx: "TypeScript", js: "JavaScript", jsx: "JavaScript", mjs: "JavaScript", py: "Python", rs: "Rust", go: "Go", java: "Java", kt: "Kotlin", cs: "C#", cpp: "C++", cc: "C++", c: "C", h: "C/C++", hpp: "C++", php: "PHP", rb: "Ruby", swift: "Swift", html: "HTML", css: "CSS", scss: "CSS", sql: "SQL", dart: "Dart", vue: "Vue", svelte: "Svelte" };

export function study(files: FileInfo[]): StudyReport {
  const langs = new Map<string, { files: number; lines: number }>();
  let lines = 0;
  for (const f of files) {
    const ext = f.path.split(".").pop()?.toLowerCase() ?? "";
    const lang = LANG[ext];
    const n = f.text ? f.text.split("\n").length : 0;
    lines += n;
    if (lang) {
      const cur = langs.get(lang) ?? { files: 0, lines: 0 };
      langs.set(lang, { files: cur.files + 1, lines: cur.lines + n });
    }
  }
  const byName = (re: RegExp) => files.filter((f) => re.test(f.path));
  const deps: { source: string; names: string[] }[] = [];
  const findings: Finding[] = [];
  for (const f of byName(/(^|\/)package\.json$/)) {
    try {
      const j = JSON.parse(f.text ?? "{}") as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      const names = [...Object.keys(j.dependencies ?? {}), ...Object.keys(j.devDependencies ?? {})];
      deps.push({ source: f.path, names });
      const tech: [string, string][] = [["react", "React"], ["vue", "Vue"], ["svelte", "Svelte"], ["@angular/core", "Angular"], ["next", "Next.js"], ["vite", "Vite"], ["electron", "Electron"], ["@tauri-apps/api", "Tauri"], ["express", "Express"], ["@nestjs/core", "NestJS"], ["tailwindcss", "Tailwind CSS"], ["three", "Three.js"], ["phaser", "Phaser (game)"]];
      for (const [dep, name] of tech) if (names.includes(dep)) findings.push({ what: name, evidence: `${f.path}: ${dep}`, confidence: "high" });
    } catch {
      findings.push({ what: "package.json", evidence: `${f.path}: invalid JSON`, confidence: "low" });
    }
  }
  for (const f of byName(/(^|\/)Cargo\.toml$/)) {
    const names = [...(f.text ?? "").matchAll(/^([a-zA-Z0-9_-]+)\s*=/gm)].map((m) => m[1]).filter((n) => !["name", "version", "edition", "authors", "description", "license"].includes(n));
    deps.push({ source: f.path, names });
    findings.push({ what: "Rust (Cargo)", evidence: f.path, confidence: "high" });
  }
  for (const f of byName(/(^|\/)requirements\.txt$/)) deps.push({ source: f.path, names: (f.text ?? "").split("\n").map((l) => l.split(/[=<>~!\s;[]/)[0].trim()).filter((l) => l && !l.startsWith("#")) });
  for (const [re, what] of [[/\.csproj$/, ".NET project"], [/(^|\/)go\.mod$/, "Go module"], [/(^|\/)pubspec\.yaml$/, "Flutter / Dart"], [/(^|\/)CMakeLists\.txt$/, "CMake (C/C++)"], [/AndroidManifest\.xml$/, "Android app"], [/(^|\/)Dockerfile$/, "Docker"], [/\.unity$|ProjectSettings\/ProjectVersion\.txt$/, "Unity (game)"], [/project\.godot$/, "Godot (game)"]] as [RegExp, string][]) {
    const hit = byName(re)[0];
    if (hit) findings.push({ what, evidence: hit.path, confidence: "high" });
  }
  const entryPoints = byName(/(^|\/)(main\.(rs|go|py|c|cpp|ts|tsx|js)|index\.(html|ts|tsx|js)|Program\.cs|App\.(tsx|jsx|vue)|lib\.rs)$/).map((f) => f.path).slice(0, 20);
  if (!files.some((f) => /(\.test\.|\.spec\.|(^|\/)tests?\/|_test\.)/.test(f.path))) findings.push({ what: "No automated tests found", evidence: "no *.test.* / tests/ files", confidence: "medium" });
  return {
    files: files.length,
    bytes: files.reduce((a, f) => a + f.size, 0),
    lines,
    languages: [...langs.entries()].map(([lang, v]) => ({ lang, ...v })).sort((a, b) => b.lines - a.lines),
    dependencies: deps,
    findings,
    entryPoints,
  };
}
