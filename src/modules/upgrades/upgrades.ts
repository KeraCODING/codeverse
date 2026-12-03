// Upgrade Theater: reads the project's dependency manifests, asks the public registries for the
// latest versions (only when online, only when you press the button) and stages the upgrades by risk.
// It never changes your files: it produces the commands and a plan.

export type Eco = "npm" | "cargo" | "pypi" | "go";
export interface Dep { eco: Eco; name: string; spec: string; current: string | null; dev: boolean; file: string }
export type Bump = "major" | "minor" | "patch" | "same" | "unknown";

/** Plain version from a range or pin: "^1.2.3" → "1.2.3", ">=2,<3" → "2", "~0.4" → "0.4". */
export function baseVersion(spec: string): string | null {
  const m = spec.match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
  return m ? [m[1], m[2], m[3]].filter((x) => x !== undefined).join(".") : null;
}

export function bumpOf(current: string | null, latest: string | null): Bump {
  if (!current || !latest) return "unknown";
  const a = current.split(".").map(Number), b = latest.replace(/^v/, "").split(/[.-]/).map(Number);
  for (let i = 0; i < 3; i++) {
    const x = a[i] ?? 0, y = b[i] ?? 0;
    if (Number.isNaN(y)) return "unknown";
    if (y > x) {
      // 0.x: a minor bump is breaking by semver convention
      if (i === 0 || (i === 1 && (a[0] ?? 0) === 0)) return "major";
      return i === 1 ? "minor" : "patch";
    }
    if (y < x) return "same";
  }
  return "same";
}

export function parseManifest(file: string, text: string): Dep[] {
  const name = file.split("/").pop()!.toLowerCase();
  const out: Dep[] = [];
  if (name === "package.json") {
    try {
      const j = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
      for (const [sec, dev] of [["dependencies", false], ["devDependencies", true]] as const)
        for (const [n, v] of Object.entries(j[sec] ?? {})) if (typeof v === "string" && !/^(file|link|workspace|git|github|https?):/.test(v)) out.push({ eco: "npm", name: n, spec: v, current: baseVersion(v), dev, file });
    } catch {
      /* invalid JSON */
    }
  } else if (name === "cargo.toml") {
    let sec = "";
    for (const raw of text.split(/\r?\n/)) {
      const l = raw.replace(/#.*$/, "").trim();
      const h = l.match(/^\[([^\]]+)\]$/);
      if (h) { sec = h[1]; continue; }
      if (!/^(dependencies|dev-dependencies|build-dependencies)$/.test(sec) && !/^target\..*\.dependencies$/.test(sec)) continue;
      const m = l.match(/^([A-Za-z0-9_-]+)\s*=\s*(?:"([^"]+)"|\{.*?version\s*=\s*"([^"]+)")/);
      if (m) out.push({ eco: "cargo", name: m[1], spec: m[2] ?? m[3], current: baseVersion(m[2] ?? m[3]), dev: sec !== "dependencies" && !sec.startsWith("target"), file });
    }
  } else if (/^requirements.*\.txt$/.test(name)) {
    for (const raw of text.split(/\r?\n/)) {
      const l = raw.replace(/#.*$/, "").trim();
      const m = l.match(/^([A-Za-z0-9_.-]+)(?:\[[^\]]*\])?\s*((?:==|>=|~=|<=|>|<)\s*[\w.*]+(?:\s*,\s*(?:==|>=|<=|<|>|!=)\s*[\w.*]+)*)?/);
      if (m && !l.startsWith("-")) out.push({ eco: "pypi", name: m[1], spec: m[2]?.replace(/\s/g, "") ?? "*", current: m[2] ? baseVersion(m[2]) : null, dev: /dev/.test(name), file });
    }
  } else if (name === "go.mod") {
    let block = false;
    for (const raw of text.split(/\r?\n/)) {
      const l = raw.replace(/\/\/.*$/, "").trim();
      if (/^require\s*\($/.test(l)) { block = true; continue; }
      if (block && l === ")") { block = false; continue; }
      const m = (block ? l : l.replace(/^require\s+/, "")).match(/^([\w.-]+\/[\w./-]+)\s+(v[\w.+-]+)/);
      if (m && (block || l.startsWith("require"))) out.push({ eco: "go", name: m[1], spec: m[2], current: baseVersion(m[2]), dev: false, file });
    }
  }
  return out;
}

export const MANIFEST = /^(package\.json|cargo\.toml|requirements.*\.txt|go\.mod)$/i;

export function registryUrl(d: Dep): string {
  const n = encodeURIComponent(d.name).replace(/^%40/, "@");
  return { npm: `https://registry.npmjs.org/${n.replace("/", "%2F")}/latest`, cargo: `https://crates.io/api/v1/crates/${n}`, pypi: `https://pypi.org/pypi/${n}/json`, go: `https://proxy.golang.org/${d.name.toLowerCase()}/@latest` }[d.eco];
}
export function latestFrom(d: Dep, json: unknown): string | null {
  const j = json as Record<string, Record<string, unknown> & { version?: string }> & { version?: string; Version?: string };
  const v = d.eco === "npm" ? j.version : d.eco === "cargo" ? (j.crate?.max_stable_version ?? j.crate?.max_version) : d.eco === "pypi" ? j.info?.version : j.Version;
  return typeof v === "string" ? v.replace(/^v/, "") : null;
}

export function command(d: Dep, latest: string): string {
  switch (d.eco) {
    case "npm": return `npm install ${d.name}@^${latest}${d.dev ? " --save-dev" : ""}`;
    case "cargo": return `cargo add ${d.name}@${latest}${d.dev ? " --dev" : ""}`;
    case "pypi": return `pip install "${d.name}==${latest}"`;
    case "go": return `go get ${d.name}@v${latest}`;
  }
}
