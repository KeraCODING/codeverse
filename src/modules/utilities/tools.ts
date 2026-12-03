// Developer utilities: pure, offline functions (unit-tested).

export function formatJson(text: string, indent = 2): { ok: true; out: string } | { ok: false; error: string } {
  try {
    return { ok: true, out: JSON.stringify(JSON.parse(text), null, indent) };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export function regexTest(pattern: string, flags: string, input: string): { ok: true; matches: { index: number; text: string; groups: string[] }[] } | { ok: false; error: string } {
  try {
    const f = flags.includes("g") ? flags : `${flags}g`;
    const re = new RegExp(pattern, f);
    const matches: { index: number; text: string; groups: string[] }[] = [];
    let m: RegExpExecArray | null;
    let guard = 0;
    while ((m = re.exec(input)) && guard++ < 1000) {
      matches.push({ index: m.index, text: m[0], groups: m.slice(1).map((g) => g ?? "") });
      if (m[0] === "") re.lastIndex++;
    }
    return { ok: true, matches };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

export function b64encode(s: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(s)));
}
export function b64decode(s: string): string {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/").replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function decodeJwt(token: string): { header: unknown; payload: unknown; expires?: string } | null {
  const parts = token.trim().split(".");
  if (parts.length < 2) return null;
  try {
    const pad = (x: string) => x + "=".repeat((4 - (x.length % 4)) % 4);
    const header = JSON.parse(b64decode(pad(parts[0])));
    const payload = JSON.parse(b64decode(pad(parts[1])));
    const exp = (payload as { exp?: number }).exp;
    return { header, payload, expires: typeof exp === "number" ? new Date(exp * 1000).toISOString() : undefined };
  } catch {
    return null;
  }
}

export function uuidv4(): string {
  return crypto.randomUUID();
}

export async function hash(alg: "SHA-1" | "SHA-256" | "SHA-384" | "SHA-512", text: string): Promise<string> {
  const d = await crypto.subtle.digest(alg, new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = hex.trim().replace(/^#/, "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}
export function rgbToHsl([r, g, b]: [number, number, number]): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, Math.round(l * 100)];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)];
}

/** Human description of a 5-field cron expression (minute hour day month weekday). */
export function explainCron(expr: string, days: string[]): string | null {
  const f = expr.trim().split(/\s+/);
  if (f.length !== 5) return null;
  const [mi, h, dom, mon, dow] = f;
  const valid = (v: string, lo: number, hi: number) => v === "*" || v.split(",").every((p) => /^(\*|\d+)(-\d+)?(\/\d+)?$/.test(p) && p.split(/[-/]/).filter((x) => x !== "*").every((n) => +n >= lo && +n <= hi));
  if (![valid(mi, 0, 59), valid(h, 0, 23), valid(dom, 1, 31), valid(mon, 1, 12), valid(dow, 0, 7)].every(Boolean)) return null;
  const time = /^\d+$/.test(mi) && /^\d+$/.test(h) ? `${h.padStart(2, "0")}:${mi.padStart(2, "0")}` : `min ${mi}, hour ${h}`;
  const day = dow === "*" ? (dom === "*" ? "every day" : `day ${dom}`) : dow.split(",").map((d) => (/^\d$/.test(d) ? days[+d % 7] : d)).join(", ");
  return `${time} · ${day}${mon === "*" ? "" : ` · month ${mon}`}`;
}

/** Line diff (LCS). Returns lines tagged " ", "-" or "+". */
export function lineDiff(a: string, b: string): { tag: " " | "-" | "+"; text: string }[] {
  const x = a.split("\n"), y = b.split("\n");
  if (x.length * y.length > 4_000_000) return [{ tag: "-", text: "(too large to compare)" }];
  const dp: number[][] = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: { tag: " " | "-" | "+"; text: string }[] = [];
  let i = 0, j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) (out.push({ tag: " ", text: x[i] }), i++, j++);
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ tag: "-", text: x[i++] });
    else out.push({ tag: "+", text: y[j++] });
  }
  while (i < x.length) out.push({ tag: "-", text: x[i++] });
  while (j < y.length) out.push({ tag: "+", text: y[j++] });
  return out;
}

export function epochToIso(v: string): string | null {
  const n = Number(v.trim());
  if (!Number.isFinite(n)) return null;
  const ms = n > 1e12 ? n : n * 1000;
  const d = new Date(ms);
  return isNaN(d.getTime()) ? null : d.toISOString();
}
