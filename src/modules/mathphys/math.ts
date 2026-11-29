// Pure math helpers for the "physics of programming" lab. No eval anywhere.

/* ---------- number systems ---------- */
export function toBase(n: bigint, base: number) {
  return n.toString(base).toUpperCase();
}
/** Two's complement bit string of n in `bits` bits, or null if it does not fit. */
export function twos(n: number, bits: 8 | 16 | 32): string | null {
  const min = -(2 ** (bits - 1)), max = 2 ** (bits - 1) - 1;
  if (!Number.isInteger(n) || n < min || n > max) return null;
  const v = n < 0 ? 2 ** bits + n : n;
  return v.toString(2).padStart(bits, "0");
}
export function fromTwos(bitsStr: string): number {
  const v = parseInt(bitsStr, 2);
  return bitsStr[0] === "1" ? v - 2 ** bitsStr.length : v;
}
export interface Float32Parts { sign: string; exponent: string; mantissa: string; biased: number; unbiased: number; stored: number; kind: "normal" | "subnormal" | "zero" | "inf" | "nan" }
export function float32(x: number): Float32Parts {
  const buf = new DataView(new ArrayBuffer(4));
  buf.setFloat32(0, x);
  const bits = buf.getUint32(0).toString(2).padStart(32, "0");
  const biased = parseInt(bits.slice(1, 9), 2);
  const man = bits.slice(9);
  const kind = biased === 255 ? (/1/.test(man) ? "nan" : "inf") : biased === 0 ? (/1/.test(man) ? "subnormal" : "zero") : "normal";
  return { sign: bits[0], exponent: bits.slice(1, 9), mantissa: man, biased, unbiased: biased - 127, stored: buf.getFloat32(0), kind };
}

/* ---------- boolean logic ---------- */
type Tok = { t: "var"; v: string } | { t: "op"; v: "and" | "or" | "xor" | "not" | "imp" } | { t: "(" } | { t: ")" } | { t: "const"; v: boolean };
export type BoolAst = { k: "var"; v: string } | { k: "const"; v: boolean } | { k: "not"; a: BoolAst } | { k: "and" | "or" | "xor" | "imp"; a: BoolAst; b: BoolAst };

export function lexBool(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /\s*(&&|\|\||->|=>|[&|^!~()¬∧∨⊕→]|\b(?:AND|OR|XOR|NOT|and|or|xor|not|true|false|1|0)\b|[A-Za-z])\s*/y;
  let i = 0;
  while (i < src.length) {
    re.lastIndex = i;
    const m = re.exec(src);
    if (!m) throw new Error(`Unexpected '${src[i]}' at ${i + 1}`);
    i = re.lastIndex;
    const s = m[1];
    const lower = s.toLowerCase();
    if (["&&", "&", "∧", "and"].includes(lower)) out.push({ t: "op", v: "and" });
    else if (["||", "|", "∨", "or"].includes(lower)) out.push({ t: "op", v: "or" });
    else if (["^", "⊕", "xor"].includes(lower)) out.push({ t: "op", v: "xor" });
    else if (["!", "~", "¬", "not"].includes(lower)) out.push({ t: "op", v: "not" });
    else if (["->", "=>", "→"].includes(s)) out.push({ t: "op", v: "imp" });
    else if (s === "(" || s === ")") out.push({ t: s });
    else if (lower === "true" || s === "1") out.push({ t: "const", v: true });
    else if (lower === "false" || s === "0") out.push({ t: "const", v: false });
    else out.push({ t: "var", v: s.toUpperCase() });
  }
  return out;
}

/** Precedence: not > and > xor > or > implies (right-assoc). */
export function parseBool(src: string): BoolAst {
  const toks = lexBool(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v: string) => peek()?.t === "op" && (peek() as { v: string }).v === v;
  const imp = (): BoolAst => {
    const a = or();
    if (isOp("imp")) { p++; return { k: "imp", a, b: imp() }; }
    return a;
  };
  const bin = (op: "or" | "xor" | "and", next: () => BoolAst) => (): BoolAst => {
    let a = next();
    while (isOp(op)) { p++; a = { k: op, a, b: next() }; }
    return a;
  };
  const unary = (): BoolAst => {
    const t = peek();
    if (!t) throw new Error("Unexpected end of expression");
    if (t.t === "op" && t.v === "not") { p++; return { k: "not", a: unary() }; }
    if (t.t === "(") {
      p++;
      const e = imp();
      if (peek()?.t !== ")") throw new Error("Missing ')'");
      p++;
      return e;
    }
    if (t.t === "var") { p++; return { k: "var", v: t.v }; }
    if (t.t === "const") { p++; return { k: "const", v: t.v }; }
    throw new Error("Expected a variable");
  };
  const and = bin("and", unary);
  const xor = bin("xor", and);
  const or = bin("or", xor);
  const ast = imp();
  if (p < toks.length) throw new Error("Unexpected token after the end");
  return ast;
}
export function varsOf(a: BoolAst, s = new Set<string>()): string[] {
  if (a.k === "var") s.add(a.v);
  else if (a.k === "not") varsOf(a.a, s);
  else if (a.k !== "const") (varsOf(a.a, s), varsOf(a.b, s));
  return [...s].sort();
}
export function evalBool(a: BoolAst, env: Record<string, boolean>): boolean {
  switch (a.k) {
    case "var": return !!env[a.v];
    case "const": return a.v;
    case "not": return !evalBool(a.a, env);
    case "and": return evalBool(a.a, env) && evalBool(a.b, env);
    case "or": return evalBool(a.a, env) || evalBool(a.b, env);
    case "xor": return evalBool(a.a, env) !== evalBool(a.b, env);
    case "imp": return !evalBool(a.a, env) || evalBool(a.b, env);
  }
}
export function truthTable(src: string) {
  const ast = parseBool(src);
  const vars = varsOf(ast);
  if (vars.length > 6) throw new Error("At most 6 variables");
  const rows = Array.from({ length: 2 ** vars.length }, (_, i) => {
    const env = Object.fromEntries(vars.map((v, j) => [v, !!((i >> (vars.length - 1 - j)) & 1)]));
    return { env, out: evalBool(ast, env) };
  });
  const ones = rows.filter((r) => r.out).length;
  return { vars, rows, kind: ones === rows.length ? "tautology" : ones === 0 ? "contradiction" : "contingent" } as const;
}

/* ---------- vectors & matrices ---------- */
export type M2 = [number, number, number, number]; // a b / c d
export const apply = (m: M2, [x, y]: [number, number]): [number, number] => [m[0] * x + m[1] * y, m[2] * x + m[3] * y];
export const det = (m: M2) => m[0] * m[3] - m[1] * m[2];
export const mul = (p: M2, q: M2): M2 => [p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3], p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3]];
export const rotation = (deg: number): M2 => {
  const r = (deg * Math.PI) / 180;
  return [Math.cos(r), -Math.sin(r), Math.sin(r), Math.cos(r)];
};
export const dot = (a: [number, number], b: [number, number]) => a[0] * b[0] + a[1] * b[1];
export const len = (a: [number, number]) => Math.hypot(a[0], a[1]);
export const angleBetween = (a: [number, number], b: [number, number]) => (Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b) || 1)))) * 180) / Math.PI;

/* ---------- probability ---------- */
export function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Theoretical distribution of the sum of `dice` six-sided dice. */
export function diceDistribution(dice: number): Map<number, number> {
  let dist = new Map([[0, 1]]);
  for (let d = 0; d < dice; d++) {
    const next = new Map<number, number>();
    for (const [s, p] of dist) for (let f = 1; f <= 6; f++) next.set(s + f, (next.get(s + f) ?? 0) + p / 6);
    dist = next;
  }
  return dist;
}
export function rollDice(dice: number, n: number, rnd: () => number) {
  const counts = new Map<number, number>();
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let d = 0; d < dice; d++) s += 1 + Math.floor(rnd() * 6);
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return counts;
}
export function monteCarloPi(n: number, rnd: () => number) {
  const pts: [number, number, boolean][] = [];
  let inside = 0;
  for (let i = 0; i < n; i++) {
    const x = rnd(), y = rnd();
    const ok = x * x + y * y <= 1;
    if (ok) inside++;
    if (i < 3000) pts.push([x, y, ok]);
  }
  return { estimate: (4 * inside) / n, pts };
}

/* ---------- computational geometry ---------- */
export type Pt = [number, number];
export const cross = (o: Pt, a: Pt, b: Pt) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
/** Andrew's monotone chain. Returns hull in counter-clockwise order. */
export function convexHull(points: Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const lower: Pt[] = [], upper: Pt[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  for (const q of [...p].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
export const polygonArea = (poly: Pt[]) => Math.abs(poly.reduce((s, p, i) => { const q = poly[(i + 1) % poly.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export function pointInPolygon(pt: Pt, poly: Pt[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt) {
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/* ---------- physics: integrators on a spring (x'' = -k x) ---------- */
export type Integrator = "euler" | "semi" | "verlet";
export function simulateSpring(method: Integrator, steps: number, dt: number, k = 1, x0 = 1) {
  let x = x0, v = 0, prevX = x0 - v * dt - 0.5 * k * x0 * dt * dt;
  const xs: number[] = [], energy: number[] = [];
  for (let i = 0; i < steps; i++) {
    const a = -k * x;
    if (method === "verlet") {
      const nx = 2 * x - prevX + a * dt * dt;
      v = (nx - prevX) / (2 * dt); // central difference: velocity at the current x
      xs.push(x);
      energy.push(0.5 * v * v + 0.5 * k * x * x);
      prevX = x;
      x = nx;
      continue;
    }
    xs.push(x);
    energy.push(0.5 * v * v + 0.5 * k * x * x);
    if (method === "euler") { const nx = x + v * dt; v = v + a * dt; x = nx; }
    else { v = v + a * dt; x = x + v * dt; }
  }
  return { xs, energy };
}
export interface Ball { x: number; y: number; vx: number; vy: number; r: number; m: number }
/** One step of balls in a box with gravity and elastic collisions. Returns total kinetic energy. */
export function stepBalls(balls: Ball[], dt: number, w: number, h: number, g = 0, restitution = 1) {
  for (const b of balls) {
    b.vy += g * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.x < b.r) (b.x = b.r), (b.vx = Math.abs(b.vx) * restitution);
    if (b.x > w - b.r) (b.x = w - b.r), (b.vx = -Math.abs(b.vx) * restitution);
    if (b.y < b.r) (b.y = b.r), (b.vy = Math.abs(b.vy) * restitution);
    if (b.y > h - b.r) (b.y = h - b.r), (b.vy = -Math.abs(b.vy) * restitution);
  }
  for (let i = 0; i < balls.length; i++)
    for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j];
      const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= a.r + b.r) continue;
      const nx = dx / dist, ny = dy / dist;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel > 0) {
        const imp = ((1 + restitution) * rel) / (1 / a.m + 1 / b.m);
        a.vx -= (imp / a.m) * nx; a.vy -= (imp / a.m) * ny;
        b.vx += (imp / b.m) * nx; b.vy += (imp / b.m) * ny;
      }
      const overlap = (a.r + b.r - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap; b.x += nx * overlap; b.y += ny * overlap;
    }
  return balls.reduce((s, b) => s + 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy), 0);
}

/* ---------- numerical methods ---------- */
export interface Fn { id: string; label: string; f: (x: number) => number; df: (x: number) => number; a: number; b: number; x0: number; exactRoot?: number; integral?: number }
export const FUNCTIONS: Fn[] = [
  { id: "sqrt2", label: "x² − 2", f: (x) => x * x - 2, df: (x) => 2 * x, a: 0, b: 2, x0: 1, exactRoot: Math.SQRT2, integral: 8 / 3 - 4 },
  { id: "cos", label: "cos(x) − x", f: (x) => Math.cos(x) - x, df: (x) => -Math.sin(x) - 1, a: 0, b: 1, x0: 0.5, exactRoot: 0.7390851332151607, integral: Math.sin(1) - 0.5 },
  { id: "cubic", label: "x³ − x − 1", f: (x) => x ** 3 - x - 1, df: (x) => 3 * x * x - 1, a: 1, b: 2, x0: 1.5, exactRoot: 1.324717957244746, integral: 15 / 4 - 3 / 2 - 1 },
  { id: "exp", label: "eˣ − 3", f: (x) => Math.exp(x) - 3, df: (x) => Math.exp(x), a: 0, b: 2, x0: 1, exactRoot: Math.log(3), integral: Math.exp(2) - 1 - 6 },
];
export function bisection(f: (x: number) => number, a: number, b: number, tol = 1e-10, max = 60) {
  const steps: { a: number; b: number; mid: number; fm: number }[] = [];
  let fa = f(a);
  if (fa * f(b) > 0) throw new Error("f(a) and f(b) must have opposite signs");
  for (let i = 0; i < max; i++) {
    const mid = (a + b) / 2, fm = f(mid);
    steps.push({ a, b, mid, fm });
    if (Math.abs(fm) < tol || (b - a) / 2 < tol) break;
    if (fa * fm < 0) b = mid;
    else (a = mid), (fa = fm);
  }
  return steps;
}
export function newton(f: (x: number) => number, df: (x: number) => number, x0: number, tol = 1e-12, max = 30) {
  const steps: { x: number; fx: number }[] = [];
  let x = x0;
  for (let i = 0; i < max; i++) {
    const fx = f(x);
    steps.push({ x, fx });
    if (Math.abs(fx) < tol) break;
    const d = df(x);
    if (d === 0) break;
    x = x - fx / d;
  }
  return steps;
}
export function trapezoid(f: (x: number) => number, a: number, b: number, n: number) {
  const h = (b - a) / n;
  let s = (f(a) + f(b)) / 2;
  for (let i = 1; i < n; i++) s += f(a + i * h);
  return s * h;
}
export function simpson(f: (x: number) => number, a: number, b: number, n: number) {
  if (n % 2) n++;
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
  return (s * h) / 3;
}
