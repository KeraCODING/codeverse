// Contract Radar: finds the HTTP contract between the server code and the client code of one
// project — routes that are declared, calls that are made — and reports the mismatches.

export interface Endpoint { method: string; path: string; norm: string; file: string; line: number; framework: string }
export interface Call { method: string; path: string; norm: string; file: string; line: number; via: string }

/** "/users/:id", "/users/{id}", "/users/<int:id>", `/users/${id}` → "/users/:p" ; query, host and trailing slash removed. */
export function normalizePath(p: string): string {
  let s = p.trim().replace(/^[a-z]+:\/\/[^/]+/i, "").replace(/^\$\{[^}]+\}/, "").split(/[?#]/)[0];
  s = s.replace(/\$\{[^}]+\}/g, ":p").replace(/\{[^}]+\}/g, ":p").replace(/<[^>]+>/g, ":p").replace(/:[A-Za-z_]\w*/g, ":p").replace(/\[[^\]]+\]/g, ":p");
  s = s.replace(/\/+/g, "/");
  if (!s.startsWith("/")) s = `/${s}`;
  if (s.length > 1) s = s.replace(/\/$/, "");
  return s.toLowerCase();
}

const M = "(get|post|put|patch|delete|head|options|all)";
const Q = "[\"'`]";
const SERVER: { fw: string; re: RegExp; method?: number; path: number; prefix?: boolean }[] = [
  { fw: "Express/Fastify/Hono", re: new RegExp(`\\b(?:app|router|server|api|fastify|r|route)\\.${M}\\s*\\(\\s*${Q}([^"'\`]+)${Q}`, "gi"), method: 1, path: 2 },
  { fw: "FastAPI/Flask", re: new RegExp(`@\\w+\\.${M}\\(\\s*${Q}([^"'\`]+)${Q}`, "gi"), method: 1, path: 2 },
  { fw: "Flask", re: new RegExp(`@\\w+\\.route\\(\\s*${Q}([^"'\`]+)${Q}(?:[^)]*methods\\s*=\\s*\\[\\s*${Q}(\\w+))?`, "gi"), method: 2, path: 1 },
  { fw: "NestJS", re: new RegExp(`@(Get|Post|Put|Patch|Delete)\\(\\s*(?:${Q}([^"'\`]*)${Q})?\\s*\\)`, "g"), method: 1, path: 2, prefix: true },
  { fw: "Spring", re: new RegExp(`@(Get|Post|Put|Patch|Delete)Mapping\\(\\s*(?:value\\s*=\\s*|path\\s*=\\s*)?${Q}([^"'\`]*)${Q}`, "g"), method: 1, path: 2, prefix: true },
  { fw: "ASP.NET", re: new RegExp(`\\[Http(Get|Post|Put|Patch|Delete)\\(\\s*${Q}([^"'\`]*)${Q}`, "g"), method: 1, path: 2, prefix: true },
  { fw: "ASP.NET minimal", re: new RegExp(`\\.Map(Get|Post|Put|Patch|Delete)\\(\\s*${Q}([^"'\`]+)${Q}`, "g"), method: 1, path: 2 },
  { fw: "Go", re: new RegExp(`\\.(GET|POST|PUT|PATCH|DELETE)\\(\\s*${Q}([^"'\`]+)${Q}`, "g"), method: 1, path: 2 },
  { fw: "Go net/http", re: new RegExp(`HandleFunc\\(\\s*${Q}(?:(GET|POST|PUT|PATCH|DELETE)\\s+)?([^"'\`]+)${Q}`, "g"), method: 1, path: 2 },
  { fw: "Axum", re: new RegExp(`\\.route\\(\\s*${Q}([^"'\`]+)${Q}\\s*,\\s*(get|post|put|patch|delete)`, "g"), method: 2, path: 1 },
  { fw: "Actix", re: new RegExp(`#\\[(get|post|put|patch|delete)\\(\\s*${Q}([^"'\`]+)${Q}`, "g"), method: 1, path: 2 },
];
const PREFIX = [new RegExp(`@Controller\\(\\s*${Q}([^"'\`]*)${Q}`), new RegExp(`@RequestMapping\\(\\s*(?:value\\s*=\\s*)?${Q}([^"'\`]*)${Q}`), new RegExp(`\\[Route\\(\\s*${Q}([^"'\`]*)${Q}`)];

const lineAt = (text: string, idx: number) => text.slice(0, idx).split("\n").length;

export function findEndpoints(file: string, text: string): Endpoint[] {
  const out: Endpoint[] = [];
  let prefix = "";
  for (const re of PREFIX) {
    const m = text.match(re);
    if (m) { prefix = m[1].replace(/\[controller\]/i, file.split("/").pop()!.replace(/Controller\.\w+$/, "").toLowerCase()); break; }
  }
  for (const r of SERVER) {
    r.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = r.re.exec(text))) {
      const raw = m[r.path] ?? "";
      if (!r.prefix && !raw.startsWith("/")) continue;
      const path = r.prefix ? `${prefix ? `/${prefix.replace(/^\//, "")}` : ""}/${raw.replace(/^\//, "")}` : raw;
      const method = (r.method ? m[r.method] : "") || "GET";
      out.push({ method: method.toUpperCase() === "ALL" ? "*" : method.toUpperCase(), path, norm: normalizePath(path), file, line: lineAt(text, m.index), framework: r.fw });
    }
  }
  const seen = new Set<string>();
  return out.filter((e) => { const k = `${e.line}|${e.method}|${e.norm}`; return !seen.has(k) && !!seen.add(k); });
}

const CLIENT: { via: string; re: RegExp; method?: number; path: number }[] = [
  { via: "fetch", re: /\bfetch\(\s*(["'`])([^"'`]*\/[^"'`]*)\1/g, path: 2 },
  { via: "axios", re: /\b(?:axios|api|http|client)\.(get|post|put|patch|delete)\(\s*(["'`])([^"'`]+)\2/gi, method: 1, path: 3 },
  { via: "requests", re: /\brequests\.(get|post|put|patch|delete)\(\s*f?(["'])([^"']+)\2/g, method: 1, path: 3 },
  { via: "HttpClient", re: /\.(Get|Post|Put|Patch|Delete)(?:Async|FromJsonAsync|AsJsonAsync)\(\s*\$?"([^"]+)"/g, method: 1, path: 2 },
];

export function findCalls(file: string, text: string): Call[] {
  const out: Call[] = [];
  for (const c of CLIENT) {
    c.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = c.re.exec(text))) {
      const raw = m[c.path];
      if (!/^(\/|https?:\/\/|\$\{)/.test(raw) || /\.(js|css|png|svg|json|html|ico|woff2?)(\?|$)/i.test(raw)) continue;
      let method = c.method ? m[c.method].toUpperCase() : "GET";
      if (c.via === "fetch") {
        const rest = text.slice(m.index + m[0].length, m.index + 400);
        const end = rest.search(/\bfetch\(|\)\s*[;\n]/);
        const near = (end >= 0 ? rest.slice(0, end) : rest).match(/method\s*:\s*["'`](\w+)["'`]/i);
        if (near) method = near[1].toUpperCase();
      }
      out.push({ method, path: raw, norm: normalizePath(raw), file, line: lineAt(text, m.index), via: c.via });
    }
  }
  return out;
}

const segMatch = (a: string, b: string) => {
  const x = a.split("/"), y = b.split("/");
  return x.length === y.length && x.every((s, i) => s === y[i] || s === ":p" || y[i] === ":p");
};
/** A call matches a route with the same method (or "*") and the same path, parameters matching anything.
 *  A client base path (e.g. "/api") in front of the server route is accepted. */
export function matchCall(call: Call, eps: Endpoint[]): Endpoint | null {
  const methodOk = (e: Endpoint) => e.method === "*" || e.method === call.method;
  return eps.find((e) => methodOk(e) && segMatch(call.norm, e.norm))
    ?? eps.find((e) => methodOk(e) && call.norm.endsWith(e.norm) && e.norm !== "/" && segMatch(call.norm.slice(call.norm.length - e.norm.length), e.norm))
    ?? null;
}

export interface Report { endpoints: Endpoint[]; calls: Call[]; broken: Call[]; wrongMethod: { call: Call; allowed: string[] }[]; unused: Endpoint[]; duplicates: Endpoint[][] }
export function analyze(files: { path: string; text: string }[]): Report {
  const endpoints = files.flatMap((f) => findEndpoints(f.path, f.text));
  const calls = files.flatMap((f) => findCalls(f.path, f.text));
  const broken: Call[] = [];
  const wrongMethod: Report["wrongMethod"] = [];
  const used = new Set<Endpoint>();
  for (const c of calls) {
    const hit = matchCall(c, endpoints);
    if (hit) { used.add(hit); continue; }
    const sameMethodless = endpoints.filter((e) => segMatch(c.norm, e.norm) || (c.norm.endsWith(e.norm) && e.norm !== "/"));
    if (sameMethodless.length) wrongMethod.push({ call: c, allowed: [...new Set(sameMethodless.map((e) => e.method))] });
    else if (endpoints.length && !/^https?:\/\//.test(c.path)) broken.push(c);
  }
  const byKey = new Map<string, Endpoint[]>();
  for (const e of endpoints) byKey.set(`${e.method} ${e.norm}`, [...(byKey.get(`${e.method} ${e.norm}`) ?? []), e]);
  return { endpoints, calls, broken, wrongMethod, unused: endpoints.filter((e) => !used.has(e)), duplicates: [...byKey.values()].filter((l) => l.length > 1) };
}
