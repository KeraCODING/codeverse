import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { navigate, useRouteParams } from "../../app/router";
import { useActivity } from "../../core/activity/activity";
import * as M from "./math";
import "./mathphys.css";

const TABS = ["numbers", "logic", "matrix", "prob", "geometry", "physics", "numeric", "practice"] as const;
type Tab = (typeof TABS)[number];

export default function MathPhysPage() {
  const { t } = useI18n();
  const [param] = useRouteParams();
  const tab: Tab = TABS.includes(param as Tab) ? (param as Tab) : "numbers";
  useActivity("mathphys", tab, `${t("module.mathphys.title")} · ${t(`mathphys.tab.${tab}`)}`, `#/mathphys/${tab}`);
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.mathphys.title")}</h1>
        <p className="muted">{t("mathphys.intro")}</p>
      </header>
      <div className="tabs" role="tablist" aria-label={t("module.mathphys.title")}>
        {TABS.map((x) => (
          <button key={x} type="button" role="tab" className="tab" aria-selected={tab === x} onClick={() => navigate(`mathphys/${x}`)}>
            {t(`mathphys.tab.${x}`)}
          </button>
        ))}
      </div>
      <p className="lab-explain">{t(`mathphys.why.${tab}`)}</p>
      {tab === "numbers" && <Numbers />}
      {tab === "logic" && <Logic />}
      {tab === "matrix" && <Matrix />}
      {tab === "prob" && <Prob />}
      {tab === "geometry" && <Geometry />}
      {tab === "physics" && <Physics />}
      {tab === "numeric" && <Numeric />}
      {tab === "practice" && <Practice />}
    </section>
  );
}

function Numbers() {
  const { t } = useI18n();
  const [raw, setRaw] = useState("42");
  const [fl, setFl] = useState("0.1");
  let n: bigint | null = null;
  try {
    n = /^-?(0x[0-9a-f]+|0b[01]+|0o[0-7]+|\d+)$/i.test(raw.trim()) ? BigInt(raw.trim().replace(/^-(0[xbo])/i, "-$1")) : null;
  } catch {
    n = null;
  }
  const num = n !== null ? Number(n) : NaN;
  const f = M.float32(Number(fl));
  return (
    <div className="lab-grid-2">
      <div className="card">
        <h2 className="lab-section-title">{t("mathphys.bases")}</h2>
        <input className="lab-input lab-mono" value={raw} onChange={(e) => setRaw(e.target.value)} aria-label={t("mathphys.integer")} placeholder="42, 0xFF, 0b1010" />
        {n === null ? <p className="err-text small">{t("mathphys.badInt")}</p> : (
          <table className="lab-table lab-mono mp-bases">
            <tbody>
              {([[2, "BIN"], [8, "OCT"], [10, "DEC"], [16, "HEX"]] as const).map(([b, name]) => (
                <tr key={b}><td>{name}</td><td>{n! < 0n ? "-" : ""}{M.toBase(n! < 0n ? -n! : n!, b)}</td></tr>
              ))}
              {([8, 16, 32] as const).map((bits) => (
                <tr key={bits}><td>int{bits}</td><td>{M.twos(num, bits)?.replace(/(.{4})(?=.)/g, "$1 ") ?? t("mathphys.overflow")}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="small muted">{t("mathphys.twosHelp")}</p>
      </div>
      <div className="card">
        <h2 className="lab-section-title">IEEE-754 float32</h2>
        <input className="lab-input lab-mono" value={fl} onChange={(e) => setFl(e.target.value)} aria-label={t("mathphys.float")} />
        <div className="mp-bits lab-mono" aria-label="bits">
          <span className="s" title={t("mathphys.sign")}>{f.sign}</span>
          <span className="e" title={t("mathphys.exponent")}>{f.exponent}</span>
          <span className="m" title={t("mathphys.mantissa")}>{f.mantissa}</span>
        </div>
        <ul className="small">
          <li><span className="mp-key s" /> {t("mathphys.sign")}: {f.sign === "1" ? "−" : "+"}</li>
          <li><span className="mp-key e" /> {t("mathphys.exponent")}: {f.biased} − 127 = {f.unbiased} ({f.kind})</li>
          <li><span className="mp-key m" /> {t("mathphys.mantissa")}: 1.{f.mantissa.replace(/0+$/, "") || "0"}₂</li>
          <li>{t("mathphys.stored")}: <code>{f.stored.toPrecision(17)}</code></li>
        </ul>
        <div className="lab-feedback">{t("mathphys.floatLesson")} <code>0.1 + 0.2 = {0.1 + 0.2}</code></div>
      </div>
    </div>
  );
}

function Logic() {
  const { t } = useI18n();
  const [src, setSrc] = useState("(A and B) or not C");
  const presets = ["A and B", "A or B", "A xor B", "not (A and B)", "not A or not B", "A -> B", "(A -> B) and (B -> A)", "A or not A"];
  let res: ReturnType<typeof M.truthTable> | null = null, err = "";
  try {
    res = M.truthTable(src);
  } catch (e) {
    err = (e as Error).message;
  }
  return (
    <div className="lab-grid-2">
      <div className="card">
        <input className="lab-input lab-mono" value={src} onChange={(e) => setSrc(e.target.value)} aria-label={t("mathphys.expression")} />
        <p className="small muted">{t("mathphys.logicSyntax")}</p>
        <div className="row wrap">{presets.map((p) => <button key={p} type="button" className="btn small lab-mono" onClick={() => setSrc(p)}>{p}</button>)}</div>
        {err && <p className="err-text small">{err}</p>}
        {res && <p className={`lab-pill ${res.kind === "tautology" ? "ok" : res.kind === "contradiction" ? "bad" : ""}`}>{t(`mathphys.kind.${res.kind}`)}</p>}
        <p className="small">{t("mathphys.deMorgan")}</p>
      </div>
      <div className="card">
        {res && (
          <table className="lab-table lab-mono mp-truth">
            <thead><tr>{res.vars.map((v) => <th key={v}>{v}</th>)}<th>{src}</th></tr></thead>
            <tbody>
              {res.rows.map((r, i) => (
                <tr key={i}>{res!.vars.map((v) => <td key={v}>{r.env[v] ? 1 : 0}</td>)}<td className={r.out ? "ok-text" : "muted"}>{r.out ? 1 : 0}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

const SHAPE: M.Pt[] = [[0, 0], [1, 0], [1, 0.2], [0.25, 0.2], [0.25, 0.5], [0.7, 0.5], [0.7, 0.7], [0.25, 0.7], [0.25, 1], [0, 1]];
function Matrix() {
  const { t } = useI18n();
  const [m, setM] = useState<M.M2>([1, 0, 0, 1]);
  const presets: [string, M.M2][] = [
    ["identity", [1, 0, 0, 1]], ["rotate45", M.rotation(45)], ["scale", [1.5, 0, 0, 0.7]], ["shear", [1, 0.6, 0, 1]], ["reflect", [-1, 0, 0, 1]], ["project", [1, 0, 0, 0]],
  ];
  const S = 60, W = 360, H = 300, ox = W / 2, oy = H / 2;
  const sx = (p: M.Pt) => `${ox + p[0] * S},${oy - p[1] * S}`;
  const d = M.det(m);
  const ex = M.apply(m, [1, 0]), ey = M.apply(m, [0, 1]);
  return (
    <div className="lab-grid-2">
      <div className="card">
        <div className="mp-matrix">
          {m.map((v, i) => (
            <label key={i} className="small">
              {"abcd"[i]} = {v.toFixed(2)}
              <input type="range" min={-2} max={2} step={0.05} value={v} onChange={(e) => setM(m.map((x, j) => (j === i ? Number(e.target.value) : x)) as M.M2)} />
            </label>
          ))}
        </div>
        <div className="row wrap">{presets.map(([k, p]) => <button key={k} type="button" className="btn small" onClick={() => setM(p)}>{t(`mathphys.m.${k}`)}</button>)}</div>
        <p className="lab-mono small">[{m[0].toFixed(2)} {m[1].toFixed(2)}; {m[2].toFixed(2)} {m[3].toFixed(2)}] · det = {d.toFixed(3)}</p>
        <p className="small">{Math.abs(d) < 1e-9 ? t("mathphys.detZero") : d < 0 ? t("mathphys.detNeg") : t("mathphys.detPos", { n: Math.abs(d).toFixed(2) })}</p>
        <p className="small muted">{t("mathphys.matrixUse")}</p>
      </div>
      <div className="card">
        <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg" role="img" aria-label={t("mathphys.tab.matrix")}>
          {Array.from({ length: 13 }, (_, i) => i - 6).map((i) => (
            <g key={i} className="mp-grid"><line x1={ox + i * S} x2={ox + i * S} y1={0} y2={H} /><line y1={oy + i * S} y2={oy + i * S} x1={0} x2={W} /></g>
          ))}
          <polygon points={SHAPE.map(sx).join(" ")} className="mp-shape ghost" />
          <polygon points={SHAPE.map((p) => sx(M.apply(m, p))).join(" ")} className="mp-shape" />
          <line x1={ox} y1={oy} x2={ox + ex[0] * S} y2={oy - ex[1] * S} className="mp-ex" />
          <line x1={ox} y1={oy} x2={ox + ey[0] * S} y2={oy - ey[1] * S} className="mp-ey" />
        </svg>
        <p className="small"><span className="mp-key ex" /> î → ({ex[0].toFixed(2)}, {ex[1].toFixed(2)}) &nbsp; <span className="mp-key ey" /> ĵ → ({ey[0].toFixed(2)}, {ey[1].toFixed(2)})</p>
      </div>
    </div>
  );
}

function Bars({ data, theory, label }: { data: [number, number][]; theory?: Map<number, number>; label: string }) {
  const max = Math.max(...data.map((d) => d[1]), ...(theory ? [...theory.values()] : [0]), 1e-9);
  const W = 420, H = 180, bw = W / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H + 18}`} className="mp-svg" role="img" aria-label={label}>
      {data.map(([k, v], i) => (
        <g key={k}>
          <rect x={i * bw + 2} y={H - (v / max) * H} width={bw - 4} height={(v / max) * H} className="mp-bar" />
          {theory && <line x1={i * bw + 2} x2={(i + 1) * bw - 2} y1={H - ((theory.get(k) ?? 0) / max) * H} y2={H - ((theory.get(k) ?? 0) / max) * H} className="mp-theory" />}
          <text x={i * bw + bw / 2} y={H + 14} textAnchor="middle" className="mp-axis">{k}</text>
        </g>
      ))}
    </svg>
  );
}

function Prob() {
  const { t } = useI18n();
  const [dice, setDice] = useState(2);
  const [n, setN] = useState(1000);
  const [seed, setSeed] = useState(1);
  const theory = useMemo(() => M.diceDistribution(dice), [dice]);
  const counts = useMemo(() => M.rollDice(dice, n, M.mulberry(seed)), [dice, n, seed]);
  const data: [number, number][] = [...theory.keys()].map((k) => [k, (counts.get(k) ?? 0) / n]);
  const mc = useMemo(() => M.monteCarloPi(n * 10, M.mulberry(seed + 99)), [n, seed]);
  const tv = data.reduce((s, [k, v]) => s + Math.abs(v - (theory.get(k) ?? 0)), 0) / 2;
  return (
    <div className="lab-grid-2">
      <div className="card">
        <div className="row wrap">
          <label className="small">{t("mathphys.dice")} <select className="lab-select" value={dice} onChange={(e) => setDice(+e.target.value)}>{[1, 2, 3, 4].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="small">{t("mathphys.rolls")} <select className="lab-select" value={n} onChange={(e) => setN(+e.target.value)}>{[10, 100, 1000, 10000, 100000].map((x) => <option key={x}>{x}</option>)}</select></label>
          <button type="button" className="btn" onClick={() => setSeed(seed + 1)}>🎲 {t("mathphys.reroll")}</button>
        </div>
        <Bars data={data} theory={theory} label={t("mathphys.dice")} />
        <p className="small">{t("mathphys.lawLarge", { d: (tv * 100).toFixed(1) })}</p>
      </div>
      <div className="card">
        <h2 className="lab-section-title">Monte Carlo π</h2>
        <svg viewBox="0 0 200 200" className="mp-svg mp-mc" role="img" aria-label="Monte Carlo">
          {mc.pts.map(([x, y, ok], i) => <circle key={i} cx={x * 200} cy={200 - y * 200} r={1} className={ok ? "in" : "out"} />)}
          <path d="M0 0 A200 200 0 0 1 200 200" className="mp-arc" />
        </svg>
        <p className="lab-mono">π ≈ {mc.estimate.toFixed(5)} (|Δ| = {Math.abs(mc.estimate - Math.PI).toFixed(5)}, n = {n * 10})</p>
        <p className="small muted">{t("mathphys.mcHelp")}</p>
      </div>
    </div>
  );
}

function Geometry() {
  const { t } = useI18n();
  const [pts, setPts] = useState<M.Pt[]>([[60, 60], [300, 80], [220, 240], [90, 200], [180, 140], [260, 160]]);
  const [probe, setProbe] = useState<M.Pt>([170, 120]);
  const [mode, setMode] = useState<"add" | "probe">("add");
  const hull = M.convexHull(pts);
  const inside = hull.length >= 3 && M.pointInPolygon(probe, hull);
  const svg = useRef<SVGSVGElement>(null);
  const click = (e: React.MouseEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const p: M.Pt = [Math.round(((e.clientX - r.left) / r.width) * 360), Math.round(((e.clientY - r.top) / r.height) * 300)];
    if (mode === "add") setPts([...pts, p]);
    else setProbe(p);
  };
  return (
    <div className="lab-grid-2">
      <div className="card">
        <svg ref={svg} viewBox="0 0 360 300" className="mp-svg mp-geo" onClick={click} role="img" aria-label={t("mathphys.tab.geometry")}>
          {hull.length >= 3 && <polygon points={hull.map((p) => p.join(",")).join(" ")} className="mp-hull" />}
          {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={4} className={hull.includes(p) ? "mp-pt on" : "mp-pt"} />)}
          <circle cx={probe[0]} cy={probe[1]} r={6} className={`mp-probe ${inside ? "in" : "out"}`} />
        </svg>
      </div>
      <div className="card">
        <div className="row wrap">
          <button type="button" className="btn" aria-pressed={mode === "add"} onClick={() => setMode("add")}>+ {t("mathphys.addPoints")}</button>
          <button type="button" className="btn" aria-pressed={mode === "probe"} onClick={() => setMode("probe")}>◎ {t("mathphys.moveProbe")}</button>
          <button type="button" className="btn" onClick={() => setPts([])}>{t("lab.reset")}</button>
        </div>
        <ul className="small">
          <li>{t("mathphys.points")}: {pts.length} · {t("mathphys.hull")}: {hull.length}</li>
          <li>{t("mathphys.area")}: {hull.length >= 3 ? M.polygonArea(hull).toFixed(0) : 0} px²</li>
          <li>{t("mathphys.probe")}: <strong className={inside ? "ok-text" : "err-text"}>{inside ? t("mathphys.inside") : t("mathphys.outside")}</strong></li>
        </ul>
        <p className="small muted">{t("mathphys.geoHelp")}</p>
      </div>
    </div>
  );
}

function LineChart({ series, label }: { series: { name: string; data: number[]; cls: string }[]; label: string }) {
  const all = series.flatMap((s) => s.data);
  const min = Math.min(...all), max = Math.max(...all);
  const W = 420, H = 150;
  const y = (v: number) => H - ((v - min) / (max - min || 1)) * (H - 10) - 5;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mp-svg" role="img" aria-label={label}>
      {series.map((s) => <polyline key={s.name} className={`mp-line ${s.cls}`} points={s.data.map((v, i) => `${(i / (s.data.length - 1)) * W},${y(v)}`).join(" ")} />)}
    </svg>
  );
}

function Physics() {
  const { t } = useI18n();
  const [dt, setDt] = useState(0.1);
  const sims = useMemo(() => (["euler", "semi", "verlet"] as const).map((m) => ({ m, ...M.simulateSpring(m, 400, dt) })), [dt]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [g, setG] = useState(0);
  const [running, setRunning] = useState(true);
  const [energy, setEnergy] = useState(0);
  const balls = useRef<M.Ball[]>([]);
  const reset = () => {
    const rnd = M.mulberry(7);
    balls.current = Array.from({ length: 12 }, (_, i) => ({ x: 30 + (i % 6) * 60, y: 40 + Math.floor(i / 6) * 70, vx: (rnd() - 0.5) * 160, vy: (rnd() - 0.5) * 160, r: 8 + rnd() * 10, m: 1 }));
    balls.current.forEach((b) => (b.m = b.r * b.r));
  };
  useEffect(() => {
    reset();
  }, []);
  useEffect(() => {
    if (!running) return;
    let raf = 0, last = performance.now(), frame = 0;
    const loop = (now: number) => {
      const step = Math.min(0.03, (now - last) / 1000);
      last = now;
      const e = M.stepBalls(balls.current, step, 400, 240, g * 300, g ? 0.85 : 1);
      if (++frame % 15 === 0) setEnergy(e);
      const c = canvas.current?.getContext("2d");
      if (c) {
        c.clearRect(0, 0, 400, 240);
        for (const b of balls.current) {
          c.beginPath();
          c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          c.fillStyle = `hsl(${(b.r * 17) % 360} 65% 60%)`;
          c.fill();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, g]);
  return (
    <div className="lab-grid-2">
      <div className="card">
        <h2 className="lab-section-title">{t("mathphys.spring")}</h2>
        <label className="small">dt = {dt} <input type="range" min={0.01} max={0.3} step={0.01} value={dt} onChange={(e) => setDt(+e.target.value)} /></label>
        <LineChart label="x(t)" series={sims.map((s) => ({ name: s.m, data: s.xs, cls: s.m }))} />
        <LineChart label="E(t)" series={sims.map((s) => ({ name: s.m, data: s.energy, cls: s.m }))} />
        <ul className="small mp-legend">
          {sims.map((s) => <li key={s.m}><span className={`mp-key ${s.m}`} /> {t(`mathphys.int.${s.m}`)} — E: {s.energy[0].toFixed(2)} → {s.energy[s.energy.length - 1].toFixed(2)}</li>)}
        </ul>
        <p className="small muted">{t("mathphys.integratorLesson")}</p>
      </div>
      <div className="card">
        <h2 className="lab-section-title">{t("mathphys.collisions")}</h2>
        <canvas ref={canvas} width={400} height={240} className="mp-canvas" aria-label={t("mathphys.collisions")} />
        <div className="row wrap">
          <button type="button" className="btn" onClick={() => setRunning(!running)}>{running ? "⏸" : "▶"}</button>
          <button type="button" className="btn" onClick={reset}>{t("lab.reset")}</button>
          <label className="small"><input type="checkbox" checked={!!g} onChange={(e) => setG(e.target.checked ? 1 : 0)} /> {t("mathphys.gravity")}</label>
          <span className="small lab-mono">E = {energy.toFixed(0)}</span>
        </div>
        <p className="small muted">{t("mathphys.collisionLesson")}</p>
      </div>
    </div>
  );
}

function Numeric() {
  const { t } = useI18n();
  const [id, setId] = useState(M.FUNCTIONS[0].id);
  const fn = M.FUNCTIONS.find((f) => f.id === id)!;
  const bis = M.bisection(fn.f, fn.a, fn.b);
  const nw = M.newton(fn.f, fn.df, fn.x0);
  const ns = [2, 4, 8, 16, 32, 64];
  return (
    <div className="lab-grid-2">
      <div className="card">
        <label className="small">f(x) = <select className="lab-select" value={id} onChange={(e) => setId(e.target.value)}>{M.FUNCTIONS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
        <h3 className="lab-section-title mt">{t("mathphys.roots")}</h3>
        <table className="lab-table lab-mono small">
          <thead><tr><th>#</th><th>{t("mathphys.bisection")}</th><th>Newton</th></tr></thead>
          <tbody>
            {Array.from({ length: Math.min(12, Math.max(bis.length, nw.length)) }, (_, i) => (
              <tr key={i}><td>{i + 1}</td><td>{bis[i]?.mid.toFixed(10) ?? "✓"}</td><td>{nw[i]?.x.toFixed(12) ?? "✓"}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="small">{t("mathphys.rootSummary", { b: bis.length, n: nw.length })}</p>
      </div>
      <div className="card">
        <h3 className="lab-section-title">{t("mathphys.integration")} ∫ [{fn.a}, {fn.b}]</h3>
        <table className="lab-table lab-mono small">
          <thead><tr><th>n</th><th>{t("mathphys.trapezoid")}</th><th>Simpson</th></tr></thead>
          <tbody>
            {ns.map((n) => (
              <tr key={n}><td>{n}</td><td>{Math.abs(M.trapezoid(fn.f, fn.a, fn.b, n) - fn.integral!).toExponential(2)}</td><td>{Math.abs(M.simpson(fn.f, fn.a, fn.b, n) - fn.integral!).toExponential(2)}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="small muted">{t("mathphys.integrationLesson")}</p>
      </div>
    </div>
  );
}

interface Q { q: string; a: string; hint: string }
function makeQuestions(seed: number, t: (k: string, p?: Record<string, string | number>) => string): Q[] {
  const r = M.mulberry(seed);
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const n1 = int(5, 250), n2 = -int(1, 120), m: M.M2 = [int(-4, 4), int(-4, 4), int(-4, 4), int(-4, 4)];
  const hx = int(16, 255);
  const p = [int(0, 6), int(0, 6)], q = [int(0, 6), int(0, 6)];
  return [
    { q: t("mathphys.q.bin", { n: n1 }), a: n1.toString(2), hint: t("mathphys.h.bin") },
    { q: t("mathphys.q.hex", { n: `0x${hx.toString(16).toUpperCase()}` }), a: String(hx), hint: t("mathphys.h.hex") },
    { q: t("mathphys.q.twos", { n: n2 }), a: M.twos(n2, 8)!, hint: t("mathphys.h.twos") },
    { q: t("mathphys.q.det", { m: `[${m[0]} ${m[1]}; ${m[2]} ${m[3]}]` }), a: String(M.det(m)), hint: "ad − bc" },
    { q: t("mathphys.q.dot", { a: `(${p})`, b: `(${q})` }), a: String(M.dot(p as [number, number], q as [number, number])), hint: "x₁x₂ + y₁y₂" },
    { q: t("mathphys.q.dice"), a: "6/36", hint: t("mathphys.h.dice") },
    { q: t("mathphys.q.xor"), a: "0110", hint: t("mathphys.h.xor") },
    { q: t("mathphys.q.bisect"), a: String(Math.ceil(Math.log2(1 / 1e-6))), hint: t("mathphys.h.bisect") },
  ];
}
const norm = (s: string) => {
  const x = s.trim().toLowerCase().replace(/\s+/g, "");
  if (/^\d+\/\d+$/.test(x)) { const [a, b] = x.split("/").map(Number); return String(+(a / b).toFixed(6)); }
  if (/^0?\.\d+$/.test(x)) return String(+Number(x).toFixed(6));
  return x.replace(/^0b/, "");
};
function Practice() {
  const { t } = useI18n();
  const [seed, setSeed] = useState(1);
  const qs = useMemo(() => makeQuestions(seed, t), [seed, t]);
  const [ans, setAns] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const right = qs.filter((q, i) => norm(ans[i] ?? "") === norm(q.a)).length;
  return (
    <div className="card">
      <ol className="mp-quiz">
        {qs.map((q, i) => {
          const ok = norm(ans[i] ?? "") === norm(q.a);
          return (
            <li key={i}>
              <div>{q.q}</div>
              <div className="row">
                <input className="lab-input lab-mono" value={ans[i] ?? ""} onChange={(e) => setAns({ ...ans, [i]: e.target.value })} aria-label={q.q} />
                {checked && <span className={ok ? "ok-text" : "err-text"}>{ok ? "✓" : `✖ ${q.a}`}</span>}
              </div>
              {checked && !ok && <div className="small muted">{q.hint}</div>}
            </li>
          );
        })}
      </ol>
      <div className="row wrap">
        <button type="button" className="btn primary" onClick={() => setChecked(true)}>{t("lab.check")}</button>
        <button type="button" className="btn" onClick={() => (setSeed(seed + 1), setAns({}), setChecked(false))}>{t("mathphys.newSet")}</button>
        {checked && <span className="lab-pill">{right} / {qs.length}</span>}
      </div>
    </div>
  );
}
