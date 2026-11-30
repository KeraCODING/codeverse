// Static project analysis: finds every file's imports, resolves them to files in the project,
// classifies files into architecture layers and detects circular dependencies.
// Pure functions (run in a Web Worker for large projects; unit-tested in Node).
import { stronglyConnected } from "../../ui/graph/layout";

export interface SourceFile {
  path: string; // forward slashes, relative to the project root
  text: string;
}

export type Layer = "presentation" | "application" | "domain" | "data" | "infrastructure" | "tests" | "assets" | "config" | "other";

export interface FileNode {
  path: string;
  lang: string;
  lines: number;
  bytes: number;
  layer: Layer;
  imports: string[]; // resolved project paths
  external: string[]; // package names
  unresolved: string[];
  symbols: { kind: "component" | "class" | "function" | "interface" | "const"; name: string }[];
}

export interface Analysis {
  files: FileNode[];
  edges: { from: string; to: string }[];
  importedBy: Record<string, string[]>;
  cycles: string[][];
  externals: { name: string; count: number }[];
  kind: string[];
  layers: Record<Layer, number>;
  skipped: number;
}

export const IGNORED_DIRS = /(^|\/)(node_modules|\.git|dist|build|out|target|\.next|\.nuxt|coverage|venv|\.venv|__pycache__|\.idea|\.vscode|bin|obj|vendor|\.gradle|Pods|\.dart_tool)(\/|$)/;
const CODE_EXT = /\.(m?[jt]sx?|cjs|vue|svelte|py|go|rs|java|kt|kts|cs|c|cc|cpp|h|hpp|swift|dart|rb|php|css|scss|sass|less|html)$/i;

export const isAnalyzable = (path: string) => CODE_EXT.test(path) && !IGNORED_DIRS.test(path);

export function langOf(path: string): string {
  const ext = path.split(".").pop()!.toLowerCase();
  const map: Record<string, string> = { ts: "typescript", tsx: "typescript", mts: "typescript", js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript", vue: "vue", svelte: "svelte", py: "python", go: "go", rs: "rust", java: "java", kt: "kotlin", kts: "kotlin", cs: "csharp", c: "c", h: "c", cc: "cpp", cpp: "cpp", hpp: "cpp", swift: "swift", dart: "dart", rb: "ruby", php: "php", css: "css", scss: "css", sass: "css", less: "css", html: "html" };
  return map[ext] ?? "other";
}

export function layerOf(path: string): Layer {
  const p = path.toLowerCase();
  if (/(^|\/)(__tests__|tests?|spec|e2e)(\/|$)|\.(test|spec)\.[a-z]+$|_test\.(go|py)$|^test_|\/test_[^/]+\.py$/.test(p)) return "tests";
  if (/\.(css|scss|sass|less)$|(^|\/)(assets|static|public|styles)(\/|$)/.test(p)) return "assets";
  if (/(^|\/)(config|settings|env)(\/|\.|$)|vite\.config|webpack|tsconfig|setup\.py$|manage\.py$/.test(p)) return "config";
  if (/(^|\/)(components?|pages|views|screens|ui|widgets|templates|layouts|app\/routes|frontend)(\/|$)|\.(vue|svelte|html)$|\.(tsx|jsx)$/.test(p)) return "presentation";
  if (/(^|\/)(services?|controllers?|handlers?|api|routes?|router|hooks|store|stores|state|usecases?|application|middleware|resolvers?)(\/|$)/.test(p)) return "application";
  if (/(^|\/)(models?|entities|entity|domain|types|schemas?|dto)(\/|$)/.test(p)) return "domain";
  if (/(^|\/)(db|database|repositories|repository|repos|dao|migrations|prisma|persistence|data)(\/|$)/.test(p)) return "data";
  if (/(^|\/)(utils?|lib|libs|helpers?|common|shared|core|infra|infrastructure|platform)(\/|$)/.test(p)) return "infrastructure";
  return "other";
}

/** Raw import specifiers of one file. */
export function importsOf(path: string, text: string): string[] {
  const lang = langOf(path);
  const out: string[] = [];
  const add = (re: RegExp, g = 1) => {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) if (m[g]) out.push(m[g]);
  };
  if (["javascript", "typescript", "vue", "svelte"].includes(lang)) {
    add(/(?:^|[\s;])import\s+(?:type\s+)?(?:[^'"`;]*?\sfrom\s+)?["']([^"']+)["']/gm);
    add(/export\s+(?:type\s+)?(?:\*|\{[^}]*\})(?:\s+as\s+\w+)?\s+from\s+["']([^"']+)["']/g);
    add(/(?:require|import)\(\s*["']([^"']+)["']\s*\)/g);
  } else if (lang === "python") {
    for (const m of text.matchAll(/^[ \t]*from[ \t]+([.\w]+)[ \t]+import[ \t]+(\([^)]*\)|[^\n#]+)/gm)) out.push(`${m[1]}:${m[2].replace(/[()\s]+/g, "").replace(/\bas\w+/g, "")}`);
    let m: RegExpExecArray | null;
    const re = /^\s*import\s+([\w., ]+)/gm;
    while ((m = re.exec(text))) for (const part of m[1].split(",")) out.push(part.trim().split(/\s+as\s+/)[0]);
  } else if (lang === "go") {
    add(/^\s*import\s+"([^"]+)"/gm);
    const block = /import\s*\(([\s\S]*?)\)/g;
    let m: RegExpExecArray | null;
    while ((m = block.exec(text))) for (const x of m[1].matchAll(/"([^"]+)"/g)) out.push(x[1]);
  } else if (lang === "rust") {
    add(/^\s*(?:pub\s+)?mod\s+(\w+)\s*;/gm);
    add(/^\s*use\s+(crate::[\w:]+|super::[\w:]+)/gm);
  } else if (lang === "java" || lang === "kotlin") add(/^\s*import\s+(?:static\s+)?([\w.]+)/gm);
  else if (lang === "csharp") add(/^\s*using\s+(?:static\s+)?([\w.]+)\s*;/gm);
  else if (lang === "c" || lang === "cpp") add(/#\s*include\s+"([^"]+)"/g);
  else if (lang === "css") add(/@import\s+(?:url\()?["']([^"']+)["']/g);
  else if (lang === "html") {
    add(/<script[^>]+src=["']([^"']+)["']/g);
    add(/<link[^>]+href=["']([^"']+\.css)["']/g);
  } else if (lang === "dart") add(/^\s*import\s+'([^']+)'/gm);
  else if (lang === "php") add(/(?:require|include)(?:_once)?\s*\(?\s*["']([^"']+)["']/g);
  else if (lang === "ruby") add(/require_relative\s+["']([^"']+)["']/g);
  return [...new Set(out)];
}

export function symbolsOf(path: string, text: string): FileNode["symbols"] {
  const lang = langOf(path);
  const out: FileNode["symbols"] = [];
  const push = (kind: FileNode["symbols"][number]["kind"], name: string) => out.length < 40 && !out.some((s) => s.name === name) && out.push({ kind, name });
  if (["javascript", "typescript"].includes(lang)) {
    const jsx = /<[A-Za-z][\w.]*[\s/>]/.test(text) && /\.(t|j)sx$/.test(path);
    for (const m of text.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/g)) push(jsx && /^[A-Z]/.test(m[1]) ? "component" : "function", m[1]);
    for (const m of text.matchAll(/(?:^|\n)\s*(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)|\w+)\s*=>/g)) push(jsx && /^[A-Z]/.test(m[1]) ? "component" : "function", m[1]);
    for (const m of text.matchAll(/(?:^|\n)\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/g)) push("class", m[1]);
    for (const m of text.matchAll(/(?:^|\n)\s*export\s+(?:interface|type)\s+([A-Za-z_$][\w$]*)/g)) push("interface", m[1]);
  } else if (lang === "python") {
    for (const m of text.matchAll(/^class\s+(\w+)/gm)) push("class", m[1]);
    for (const m of text.matchAll(/^(?:async\s+)?def\s+(\w+)/gm)) push("function", m[1]);
  } else if (["java", "kotlin", "csharp", "swift", "dart", "php", "cpp"].includes(lang)) {
    for (const m of text.matchAll(/\b(?:class|interface|struct|enum|record|object)\s+([A-Z]\w*)/g)) push("class", m[1]);
  } else if (lang === "go") {
    for (const m of text.matchAll(/^func\s+(?:\([^)]*\)\s*)?(\w+)/gm)) push("function", m[1]);
    for (const m of text.matchAll(/^type\s+(\w+)\s+(?:struct|interface)/gm)) push("class", m[1]);
  } else if (lang === "rust") {
    for (const m of text.matchAll(/^\s*(?:pub\s+)?fn\s+(\w+)/gm)) push("function", m[1]);
    for (const m of text.matchAll(/^\s*(?:pub\s+)?(?:struct|enum|trait)\s+(\w+)/gm)) push("class", m[1]);
  }
  return out;
}

const JS_EXT = ["", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte", "/index.ts", "/index.tsx", "/index.js", "/index.jsx"];

function normalize(parts: string[]): string {
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === ".") continue;
    if (p === "..") out.pop();
    else out.push(p);
  }
  return out.join("/");
}
const dirOf = (p: string) => p.split("/").slice(0, -1);

/** Resolves an import to a project file, an external package name, or null (unresolved). */
export function resolve(from: string, spec: string, files: Set<string>, byJavaClass: Map<string, string>): { file?: string; external?: string } | null {
  const lang = langOf(from);
  if (["javascript", "typescript", "vue", "svelte", "css", "html"].includes(lang)) {
    const tryAll = (base: string) => JS_EXT.map((e) => base + e).concat(lang === "css" ? [`${base}.css`, `${base}.scss`] : []).find((c) => files.has(c));
    if (spec.startsWith(".") || spec.startsWith("/")) {
      const base = spec.startsWith("/") ? normalize(spec.split("/")) : normalize([...dirOf(from), ...spec.split("/")]);
      const hit = tryAll(base) ?? (spec.startsWith("/") ? tryAll(normalize(["public", ...spec.split("/")])) : undefined);
      return hit ? { file: hit } : null;
    }
    for (const alias of [/^@\//, /^~\//, /^src\//]) {
      if (alias.test(spec)) {
        const hit = tryAll(normalize(["src", ...spec.replace(alias, "").split("/")])) ?? tryAll(normalize(spec.replace(alias, "").split("/")));
        if (hit) return { file: hit };
      }
    }
    if (/^https?:/.test(spec)) return { external: new URL(spec).host };
    const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
    return { external: pkg.replace(/^node:/, "node:") };
  }
  if (lang === "python") {
    const [modSpec, names] = spec.split(":");
    if (names) {
      // from pkg import sub → prefer the submodule file when it exists
      for (const n of names.split(",").filter((x) => x && x !== "*")) {
        const sub = resolve(from, modSpec.endsWith(".") ? `${modSpec}${n}` : `${modSpec}.${n}`, files, byJavaClass);
        if (sub?.file) return sub;
      }
      return resolve(from, modSpec, files, byJavaClass);
    }
    const dots = /^\.+/.exec(spec)?.[0].length ?? 0;
    const mod = spec.slice(dots).split(".").filter(Boolean);
    const roots = dots ? [dirOf(from).slice(0, dirOf(from).length - (dots - 1))] : [[], ["src"], dirOf(from)];
    for (const r of roots) {
      const base = normalize([...r, ...mod]);
      for (const c of [`${base}.py`, `${base}/__init__.py`]) if (files.has(c)) return { file: c };
      if (dots && !mod.length) return files.has(normalize([...r, "__init__.py"])) ? { file: normalize([...r, "__init__.py"]) } : null;
    }
    return dots ? null : { external: mod[0] };
  }
  if (lang === "java" || lang === "kotlin") {
    const hit = byJavaClass.get(spec);
    return hit ? { file: hit } : { external: spec.split(".").slice(0, 2).join(".") };
  }
  if (lang === "c" || lang === "cpp") {
    const hit = [normalize([...dirOf(from), ...spec.split("/")]), normalize(["include", ...spec.split("/")]), normalize(spec.split("/"))].find((c) => files.has(c));
    return hit ? { file: hit } : null;
  }
  if (lang === "rust") {
    if (/^\w+$/.test(spec)) {
      const hit = [normalize([...dirOf(from), `${spec}.rs`]), normalize([...dirOf(from), spec, "mod.rs"])].find((c) => files.has(c));
      return hit ? { file: hit } : null;
    }
    const parts = spec.split("::");
    const root = parts[0] === "crate" ? ["src"] : dirOf(from).slice(0, -1);
    for (let n = parts.length - 1; n >= 1; n--) {
      const base = normalize([...root, ...parts.slice(1, n + 1)]);
      const hit = [`${base}.rs`, `${base}/mod.rs`].find((c) => files.has(c));
      if (hit) return { file: hit };
    }
    return null;
  }
  if (lang === "go") {
    const tail = spec.split("/");
    for (let n = tail.length; n >= 1; n--) {
      const dir = tail.slice(-n).join("/");
      const hit = [...files].find((f) => f.endsWith(".go") && dirOf(f).join("/").endsWith(dir));
      if (hit) return { file: hit };
    }
    return { external: spec.split("/").slice(0, 3).join("/") };
  }
  if (lang === "dart") {
    if (spec.startsWith("package:")) return { external: spec.slice(8).split("/")[0] };
    const hit = normalize([...dirOf(from), ...spec.split("/")]);
    return files.has(hit) ? { file: hit } : null;
  }
  const rel = normalize([...dirOf(from), ...spec.split("/")]);
  const hit = [rel, `${rel}.rb`, `${rel}.php`].find((c) => files.has(c));
  return hit ? { file: hit } : lang === "csharp" ? { external: spec.split(".")[0] } : null;
}

export function detectKind(files: SourceFile[], externals: Set<string>): string[] {
  const has = (re: RegExp) => files.some((f) => re.test(f.path));
  const kinds: string[] = [];
  const front = ["react", "vue", "@angular/core", "svelte", "next", "solid-js"].some((x) => externals.has(x)) || has(/\.(vue|svelte|tsx|jsx)$/);
  const back = ["express", "fastify", "@nestjs/core", "koa", "django", "flask", "fastapi", "org.springframework"].some((x) => externals.has(x)) || has(/(^|\/)(manage\.py|server\.(js|ts)|app\.py|main\.go)$/);
  if (front) kinds.push("frontend");
  if (back) kinds.push("backend");
  if (front && back) kinds.push("full-stack");
  if (has(/(^|\/)src-tauri\//) || externals.has("electron") || externals.has("@tauri-apps/api")) kinds.push("desktop");
  if (has(/AndroidManifest\.xml$|\.kt$/) || has(/\.swift$/) || has(/pubspec\.yaml$|\.dart$/) || externals.has("react-native")) kinds.push("mobile");
  return kinds.length ? kinds : ["library / other"];
}

export function analyze(input: SourceFile[], maxFiles = 4000): Analysis {
  const usable = input.filter((f) => isAnalyzable(f.path));
  const files = usable.slice(0, maxFiles);
  const paths = new Set(files.map((f) => f.path));
  const byJavaClass = new Map<string, string>();
  for (const f of files)
    if (/\.(java|kt)$/.test(f.path)) {
      const pkg = /^\s*package\s+([\w.]+)/m.exec(f.text)?.[1];
      const cls = f.path.split("/").pop()!.replace(/\.(java|kt)$/, "");
      if (pkg) byJavaClass.set(`${pkg}.${cls}`, f.path);
    }
  const extCount = new Map<string, number>();
  const nodes: FileNode[] = files.map((f) => {
    const imports: string[] = [], external: string[] = [], unresolved: string[] = [];
    for (const spec of importsOf(f.path, f.text)) {
      const r = resolve(f.path, spec, paths, byJavaClass);
      if (!r) unresolved.push(spec);
      else if (r.file && r.file !== f.path) imports.push(r.file);
      else if (r.external) {
        external.push(r.external);
        extCount.set(r.external, (extCount.get(r.external) ?? 0) + 1);
      }
    }
    return { path: f.path, lang: langOf(f.path), lines: f.text.split("\n").length, bytes: f.text.length, layer: layerOf(f.path), imports: [...new Set(imports)], external: [...new Set(external)], unresolved, symbols: symbolsOf(f.path, f.text) };
  });
  const edges = nodes.flatMap((n) => n.imports.map((to) => ({ from: n.path, to })));
  const importedBy: Record<string, string[]> = {};
  for (const e of edges) (importedBy[e.to] ??= []).push(e.from);
  const cycles = stronglyConnected(nodes.map((n) => n.path), edges).filter((c) => c.length > 1 || edges.some((e) => e.from === c[0] && e.to === c[0]));
  const layers = { presentation: 0, application: 0, domain: 0, data: 0, infrastructure: 0, tests: 0, assets: 0, config: 0, other: 0 } as Record<Layer, number>;
  for (const n of nodes) layers[n.layer]++;
  return {
    files: nodes,
    edges,
    importedBy,
    cycles,
    externals: [...extCount].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    kind: detectKind(files, new Set(extCount.keys())),
    layers,
    skipped: input.length - files.length,
  };
}

/** Transitive dependency tree of one file (outgoing), depth-limited, cycle-safe. */
export function dependencyTree(a: Analysis, root: string, maxDepth = 6): { path: string; depth: number; repeat: boolean }[] {
  const byPath = new Map(a.files.map((f) => [f.path, f]));
  const out: { path: string; depth: number; repeat: boolean }[] = [];
  const seen = new Set<string>();
  const walk = (p: string, d: number) => {
    const repeat = seen.has(p);
    out.push({ path: p, depth: d, repeat });
    if (repeat || d >= maxDepth || out.length > 400) return;
    seen.add(p);
    for (const c of byPath.get(p)?.imports ?? []) walk(c, d + 1);
  };
  walk(root, 0);
  return out;
}
