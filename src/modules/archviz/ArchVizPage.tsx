import { useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { PanZoom, boundsOf } from "../../ui/graph/PanZoom";
import { forceLayout, layered } from "../../ui/graph/layout";
import { dependencyTree, isAnalyzable, type Analysis, type Layer, type SourceFile } from "./analyzer";
import AnalyzerWorker from "./analyzer.worker?worker";
import { SAMPLE_PROJECT } from "./sample";
import "./archviz.css";

const LAYERS: Layer[] = ["presentation", "application", "domain", "data", "infrastructure", "config", "tests", "assets", "other"];
const COLORS: Record<Layer, string> = { presentation: "#6fb3ff", application: "#7fe0c4", domain: "#e2b86b", data: "#d68aa8", infrastructure: "#a99bf0", config: "#9aa5b1", tests: "#c9e27a", assets: "#f0a96a", other: "#8a96a6" };
const RANK: Partial<Record<Layer, number>> = { presentation: 0, application: 1, domain: 2, data: 3, infrastructure: 3 };

type View = "graph" | "layers" | "tree" | "deps";

function runAnalysis(files: SourceFile[]): Promise<Analysis> {
  return new Promise((resolve, reject) => {
    const w = new AnalyzerWorker();
    w.onmessage = (e: MessageEvent<{ ok: boolean; analysis?: Analysis; error?: string }>) => {
      w.terminate();
      e.data.ok ? resolve(e.data.analysis!) : reject(new Error(e.data.error));
    };
    w.onerror = (e) => (w.terminate(), reject(new Error(e.message)));
    w.postMessage(files);
  });
}

export default function ArchVizPage() {
  const { t } = useI18n();
  useActivity("archviz", "main", t("module.archviz.title"), "#/archviz");
  const [a, setA] = useState<Analysis | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [view, setView] = useState<View>("graph");
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [layer, setLayer] = useState<Layer | "all">("all");
  const [hideTests, setHideTests] = useState(true);
  const [hideAssets, setHideAssets] = useState(true);
  const svgHost = useRef<HTMLDivElement>(null);

  const load = async (files: SourceFile[], label: string) => {
    setBusy(t("archviz.analyzing", { n: files.length }));
    setErr("");
    try {
      const res = await runAnalysis(files);
      setA(res);
      setName(label);
      setSel(null);
    } catch (e) {
      setErr((e as Error).message);
    }
    setBusy("");
  };
  const pickFolder = async (list: FileList | null) => {
    if (!list?.length) return;
    const all = [...list];
    const root = (all[0] as File & { webkitRelativePath: string }).webkitRelativePath.split("/")[0];
    const chosen = all.filter((f) => isAnalyzable((f as File & { webkitRelativePath: string }).webkitRelativePath) && f.size < 1_000_000).slice(0, 4000);
    setBusy(t("archviz.reading", { n: chosen.length }));
    const files: SourceFile[] = [];
    for (const f of chosen) files.push({ path: (f as File & { webkitRelativePath: string }).webkitRelativePath.split("/").slice(1).join("/"), text: await f.text() });
    load(files, root);
  };

  const visible = useMemo(() => {
    if (!a) return [];
    const m = q.trim().toLowerCase();
    return a.files.filter((f) => (layer === "all" || f.layer === layer) && !(hideTests && f.layer === "tests") && !(hideAssets && f.layer === "assets") && (!m || f.path.toLowerCase().includes(m) || f.symbols.some((s) => s.name.toLowerCase().includes(m))));
  }, [a, q, layer, hideTests, hideAssets]);
  const visibleSet = new Set(visible.map((f) => f.path));
  const edges = a ? a.edges.filter((e) => visibleSet.has(e.from) && visibleSet.has(e.to)) : [];
  const cycleSet = new Set(a?.cycles.flat() ?? []);
  const cycleEdge = (e: { from: string; to: string }) => a?.cycles.some((c) => c.includes(e.from) && c.includes(e.to));
  const violation = (e: { from: string; to: string }) => {
    const f = a!.files.find((x) => x.path === e.from)!, g = a!.files.find((x) => x.path === e.to)!;
    const rf = RANK[f.layer], rg = RANK[g.layer];
    return rf !== undefined && rg !== undefined && rg < rf;
  };

  const pos = useMemo(() => {
    if (view === "layers") {
      const out = new Map<string, { x: number; y: number }>();
      const cols = LAYERS.filter((l) => visible.some((f) => f.layer === l));
      cols.forEach((l, ci) => visible.filter((f) => f.layer === l).forEach((f, i) => out.set(f.path, { x: ci * 260, y: i * 46 })));
      return out;
    }
    const nodes = visible.map((f) => ({ id: f.path }));
    return visible.length <= 260 ? forceLayout(nodes, edges, { seed: 3 }) : layered(visible.map((f) => f.path), edges, { dx: 160, dy: 80 });
  }, [visible, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const selFile = a?.files.find((f) => f.path === sel);
  const near = sel ? new Set([sel, ...(selFile?.imports ?? []), ...(a?.importedBy[sel] ?? [])]) : null;

  const exportSvg = () => {
    const svg = svgHost.current?.querySelector("svg");
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.insertAdjacentHTML("afterbegin", `<style>text{font:11px sans-serif;fill:#223}line,path{stroke:#889}</style>`);
    download(`${name || "architecture"}.svg`, new XMLSerializer().serializeToString(clone), "image/svg+xml");
  };

  return (
    <section className="page av-arch" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.archviz.title")}</h1>
        <p className="muted">{t("archviz.intro")}</p>
      </header>
      <div className="lab-toolbar">
        <label className="btn primary">
          📁 {t("archviz.pickFolder")}
          {/* @ts-expect-error: non-standard but supported by Chromium/WebView2 */}
          <input type="file" webkitdirectory="" directory="" multiple hidden onChange={(e) => pickFolder(e.target.files)} />
        </label>
        <button type="button" className="btn" onClick={() => load(SAMPLE_PROJECT, "sample-shop")}>
          {t("archviz.sample")}
        </button>
        {a && (
          <>
            <button type="button" className="btn" onClick={exportSvg}>
              ⬇ SVG
            </button>
            <button type="button" className="btn" onClick={() => download(`${name}-report.json`, JSON.stringify(a, null, 2), "application/json")}>
              ⬇ JSON
            </button>
          </>
        )}
        {busy && <span className="small muted">{busy}</span>}
      </div>
      <p className="small muted">{t("archviz.privacy")}</p>
      {err && <p className="lab-feedback bad">{err}</p>}
      {a && (
        <>
          <div className="lab-stat-row">
            <div className="lab-stat">
              <b>{a.files.length}</b>
              <span>{t("archviz.files")}</span>
            </div>
            <div className="lab-stat">
              <b>{a.edges.length}</b>
              <span>{t("archviz.imports")}</span>
            </div>
            <div className="lab-stat">
              <b className={a.cycles.length ? "err-text" : "ok-text"}>{a.cycles.length}</b>
              <span>{t("archviz.cycles")}</span>
            </div>
            <div className="lab-stat">
              <b>{a.externals.length}</b>
              <span>{t("archviz.packages")}</span>
            </div>
            <div className="lab-stat">
              <b>{a.files.reduce((s, f) => s + f.lines, 0).toLocaleString()}</b>
              <span>{t("archviz.lines")}</span>
            </div>
            <div className="lab-stat">
              <b>{a.kind.join(" · ")}</b>
              <span>{t("archviz.kind")}</span>
            </div>
          </div>
          <div className="lab-toolbar mt">
            <div className="tabs" role="tablist">
              {(["graph", "layers", "tree", "deps"] as View[]).map((v) => (
                <button key={v} type="button" role="tab" className="tab" aria-selected={view === v} onClick={() => setView(v)}>
                  {t(`archviz.view.${v}`)}
                </button>
              ))}
            </div>
            <input className="lab-input" type="search" placeholder={t("archviz.searchPh")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("lab.search")} />
            <select className="lab-select" value={layer} onChange={(e) => setLayer(e.target.value as Layer | "all")} aria-label={t("archviz.layer")}>
              <option value="all">{t("lab.all")}</option>
              {LAYERS.map((l) => (
                <option key={l} value={l}>
                  {t(`archviz.layer.${l}`)} ({a.layers[l]})
                </option>
              ))}
            </select>
            <label className="small">
              <input type="checkbox" checked={hideTests} onChange={(e) => setHideTests(e.target.checked)} /> {t("archviz.hideTests")}
            </label>
            <label className="small">
              <input type="checkbox" checked={hideAssets} onChange={(e) => setHideAssets(e.target.checked)} /> {t("archviz.hideAssets")}
            </label>
          </div>
          <div className="lab-grid">
            <div ref={svgHost}>
              {(view === "graph" || view === "layers") && (
                <PanZoom width={900} height={620} bounds={boundsOf([...pos.values()], 80)} label={t("module.archviz.title")} onBackgroundClick={() => setSel(null)}>
                  <defs>
                    <marker id="ax-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
                    </marker>
                  </defs>
                  {view === "layers" &&
                    LAYERS.filter((l) => visible.some((f) => f.layer === l)).map((l, ci) => (
                      <text key={l} x={ci * 260} y={-34} textAnchor="middle" className="ax-col" fill={COLORS[l]}>
                        {t(`archviz.layer.${l}`)}
                      </text>
                    ))}
                  {edges.map((e, i) => {
                    const p1 = pos.get(e.from), p2 = pos.get(e.to);
                    if (!p1 || !p2) return null;
                    const cyc = cycleEdge(e), vio = violation(e);
                    const on = sel && (e.from === sel || e.to === sel);
                    return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className={`g-edge${cyc ? " cycle" : ""}${on ? " hi" : ""}${vio ? " ax-vio" : ""}${sel && !on ? " dim" : ""}`} markerEnd="url(#ax-arrow)" />;
                  })}
                  {visible.map((f) => {
                    const p = pos.get(f.path);
                    if (!p) return null;
                    const short = f.path.split("/").pop()!;
                    const r = 7 + Math.min(10, (a.importedBy[f.path]?.length ?? 0) * 1.5);
                    return (
                      <g key={f.path} className={`g-node${sel === f.path ? " sel" : ""}${cycleSet.has(f.path) ? " cycle" : ""}${near && !near.has(f.path) ? " dim" : ""}`} data-node tabIndex={0} role="button" aria-label={f.path} onClick={() => setSel(f.path)} onKeyDown={(ev) => ev.key === "Enter" && setSel(f.path)}>
                        <circle cx={p.x} cy={p.y} r={r} style={{ fill: COLORS[f.layer] }} />
                        <text x={p.x + r + 4} y={p.y + 4}>
                          {short}
                        </text>
                      </g>
                    );
                  })}
                </PanZoom>
              )}
              {view === "tree" && <FolderTree a={a} visible={visibleSet} onSelect={setSel} sel={sel} />}
              {view === "deps" && (sel ? <DepTree a={a} root={sel} onSelect={setSel} /> : <p className="muted">{t("archviz.pickFile")}</p>)}
              <div className="ax-legend small">
                {LAYERS.filter((l) => a.layers[l]).map((l) => (
                  <span key={l}>
                    <i style={{ background: COLORS[l] }} /> {t(`archviz.layer.${l}`)}
                  </span>
                ))}
                <span>
                  <i className="ax-red" /> {t("archviz.cycleEdge")}
                </span>
                <span>
                  <i className="ax-dash" /> {t("archviz.violation")}
                </span>
              </div>
            </div>
            <div className="card ax-inspector">
              {selFile ? (
                <>
                  <h2 className="lab-mono ax-path">{selFile.path}</h2>
                  <p className="small">
                    <span className="lab-pill" style={{ borderColor: COLORS[selFile.layer] }}>
                      {t(`archviz.layer.${selFile.layer}`)}
                    </span>{" "}
                    {selFile.lang} · {selFile.lines} {t("archviz.lines")} · {(selFile.bytes / 1024).toFixed(1)} KB
                  </p>
                  {cycleSet.has(selFile.path) && <p className="lab-feedback bad small">{t("archviz.inCycle")}</p>}
                  <h3 className="lab-section-title">{t("archviz.symbols")}</h3>
                  <div className="chips">{selFile.symbols.length ? selFile.symbols.map((s) => <span key={s.name} className="lab-pill">{s.kind === "component" ? "⚛ " : s.kind === "class" ? "◆ " : s.kind === "interface" ? "◇ " : "ƒ "}{s.name}</span>) : <span className="small muted">—</span>}</div>
                  <h3 className="lab-section-title">{t("archviz.importsFrom", { n: selFile.imports.length })}</h3>
                  <FileList list={selFile.imports} onSelect={setSel} />
                  <h3 className="lab-section-title">{t("archviz.importedBy", { n: a.importedBy[selFile.path]?.length ?? 0 })}</h3>
                  <FileList list={a.importedBy[selFile.path] ?? []} onSelect={setSel} />
                  {selFile.external.length > 0 && (
                    <>
                      <h3 className="lab-section-title">{t("archviz.externalDeps")}</h3>
                      <div className="chips">{selFile.external.map((x) => <span key={x} className="lab-pill">📦 {x}</span>)}</div>
                    </>
                  )}
                  {selFile.unresolved.length > 0 && <p className="small muted">{t("archviz.unresolved")}: {selFile.unresolved.join(", ")}</p>}
                </>
              ) : (
                <>
                  <h2>{name}</h2>
                  <h3 className="lab-section-title">{t("archviz.topPackages")}</h3>
                  <div className="chips">{a.externals.slice(0, 18).map((x) => <span key={x.name} className="lab-pill">📦 {x.name} ×{x.count}</span>)}</div>
                  <h3 className="lab-section-title">{t("archviz.cycles")}</h3>
                  {a.cycles.length ? a.cycles.slice(0, 8).map((c, i) => <p key={i} className="small lab-mono err-text">↻ {c.join(" → ")}</p>) : <p className="small ok-text">{t("archviz.noCycles")}</p>}
                  <h3 className="lab-section-title">{t("archviz.hubs")}</h3>
                  <FileList list={[...a.files].sort((x, y) => (a.importedBy[y.path]?.length ?? 0) - (a.importedBy[x.path]?.length ?? 0)).slice(0, 6).map((f) => f.path)} onSelect={setSel} counts={a.importedBy} />
                  {a.skipped > 0 && <p className="small muted">{t("archviz.skipped", { n: a.skipped })}</p>}
                </>
              )}
            </div>
          </div>
        </>
      )}
      {!a && !busy && <p className="lab-explain mt">{t("archviz.empty")}</p>}
    </section>
  );
}

function FileList({ list, onSelect, counts }: { list: string[]; onSelect: (p: string) => void; counts?: Record<string, string[]> }) {
  if (!list.length) return <p className="small muted">—</p>;
  return (
    <ul className="lab-list">
      {list.map((p) => (
        <li key={p}>
          <button type="button" className="lab-list-btn small lab-mono" onClick={() => onSelect(p)}>
            {p} {counts && <span className="lab-pill">{counts[p]?.length ?? 0}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

function DepTree({ a, root, onSelect }: { a: Analysis; root: string; onSelect: (p: string) => void }) {
  const { t } = useI18n();
  return (
    <div className="card">
      <h3 className="lab-section-title">{t("archviz.depTree")}</h3>
      <ul className="ax-tree">
        {dependencyTree(a, root).map((n, i) => (
          <li key={i} style={{ paddingLeft: n.depth * 18 }}>
            <button type="button" className="link lab-mono small" onClick={() => onSelect(n.path)}>
              {n.depth ? "└─ " : ""}
              {n.path}
            </button>
            {n.repeat && <span className="small muted"> ({t("archviz.seenAbove")})</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FolderTree({ a, visible, onSelect, sel }: { a: Analysis; visible: Set<string>; onSelect: (p: string) => void; sel: string | null }) {
  interface Dir {
    name: string;
    dirs: Map<string, Dir>;
    files: string[];
    count: number;
    lines: number;
  }
  const root: Dir = { name: "/", dirs: new Map(), files: [], count: 0, lines: 0 };
  for (const f of a.files) {
    if (!visible.has(f.path)) continue;
    const parts = f.path.split("/");
    let d = root;
    root.count++;
    root.lines += f.lines;
    for (const p of parts.slice(0, -1)) {
      if (!d.dirs.has(p)) d.dirs.set(p, { name: p, dirs: new Map(), files: [], count: 0, lines: 0 });
      d = d.dirs.get(p)!;
      d.count++;
      d.lines += f.lines;
    }
    d.files.push(f.path);
  }
  const render = (d: Dir, depth: number) => (
    <ul className="br-dom">
      {[...d.dirs.values()].sort((x, y) => x.name.localeCompare(y.name)).map((c) => (
        <li key={c.name}>
          <details open={depth < 2}>
            <summary>
              📁 {c.name} <span className="small muted">({c.count} · {c.lines.toLocaleString()} lines)</span>
            </summary>
            {render(c, depth + 1)}
          </details>
        </li>
      ))}
      {d.files.sort().map((p) => (
        <li key={p}>
          <button type="button" className={`link lab-mono small${sel === p ? " ok-text" : ""}`} onClick={() => onSelect(p)}>
            📄 {p.split("/").pop()}
          </button>
        </li>
      ))}
    </ul>
  );
  return <div className="card lab-scroll ax-folder">{render(root, 0)}</div>;
}

function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
