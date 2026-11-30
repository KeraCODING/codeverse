import { useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { PlayerBar } from "../../ui/player/PlayerBar";
import { useStepPlayer } from "../../ui/player/useStepPlayer";
import { KIND_INFO, KINDS, PROTOCOLS, TEMPLATES, newId, requestPath, review, type Comp, type CompKind, type Diagram, type Link, type Protocol } from "./model";
import "./archbuilder.css";

const NW = 150, NH = 54;
const blank = (): Diagram => ({ id: newId("d"), name: "My architecture", comps: [], links: [], updatedAt: Date.now() });

export default function ArchBuilderPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  useActivity("archbuilder", "main", t("module.archbuilder.title"), "#/archbuilder");
  const [all, setAll] = useLocalState<Diagram[]>("cv.arch.diagrams", []);
  const [curId, setCurId] = useLocalState<string>("cv.arch.current", "");
  const [d, setD] = useState<Diagram>(() => all.find((x) => x.id === curId) ?? { ...blank(), ...fromTemplate("microservices") });
  const [sel, setSel] = useState<{ type: "comp" | "link"; id: string } | null>(null);
  const [connectFrom, setConnectFrom] = useState<string | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [sim, setSim] = useState<string[] | null>(null);
  const [saved, setSaved] = useState(true);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const W = Math.max(900, ...d.comps.map((x) => x.x + NW + 40));
  const H = Math.max(520, ...d.comps.map((x) => x.y + NH + 40));
  const warnings = useMemo(() => review(d), [d]);
  const p = useStepPlayer(Math.max(1, (sim?.length ?? 1) - 0), 900);

  function fromTemplate(id: string): Pick<Diagram, "comps" | "links" | "template"> {
    const tp = TEMPLATES.find((x) => x.id === id)!;
    return { comps: structuredClone(tp.comps), links: structuredClone(tp.links), template: id };
  }
  const edit = (fn: (x: Diagram) => Diagram) => {
    setD((x) => fn(structuredClone(x)));
    setSaved(false);
  };
  const save = () => {
    const next = { ...d, updatedAt: Date.now() };
    setAll((list) => [next, ...list.filter((x) => x.id !== d.id)]);
    setCurId(d.id);
    setSaved(true);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && sel && !(e.target as HTMLElement).closest("input,textarea,select")) remove();
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });

  const toWorld = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const add = (kind: CompKind, at?: { x: number; y: number }) => {
    const id = newId("c");
    const pos = at ?? { x: 60 + (d.comps.length % 5) * 170, y: 40 + Math.floor(d.comps.length / 5) * 100 };
    edit((x) => ({ ...x, comps: [...x.comps, { id, kind, name: tx(KIND_INFO[kind].label), tech: "", x: Math.round(pos.x - NW / 2), y: Math.round(pos.y - NH / 2), notes: "" }] }));
    setSel({ type: "comp", id });
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    const kind = e.dataTransfer.getData("text/x-comp") as CompKind;
    if (KINDS.includes(kind)) add(kind, toWorld(e));
  };
  const onNodeDown = (e: PointerEvent, c: Comp) => {
    e.stopPropagation();
    if (connectMode) {
      if (!connectFrom) setConnectFrom(c.id);
      else if (connectFrom !== c.id) {
        const id = newId("l");
        edit((x) => ({ ...x, links: [...x.links, { id, from: connectFrom, to: c.id, protocol: "HTTP/REST", label: "", async: false }] }));
        setConnectFrom(null);
        setSel({ type: "link", id });
      }
      return;
    }
    const w = toWorld(e);
    drag.current = { id: c.id, dx: w.x - c.x, dy: w.y - c.y };
    setSel({ type: "comp", id: c.id });
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const w = toWorld(e);
    setD((x) => ({ ...x, comps: x.comps.map((c) => (c.id === g.id ? { ...c, x: Math.max(0, Math.round(w.x - g.dx)), y: Math.max(0, Math.round(w.y - g.dy)) } : c)) }));
    setSaved(false);
  };
  const remove = () => {
    if (!sel) return;
    if (sel.type === "comp") edit((x) => ({ ...x, comps: x.comps.filter((c) => c.id !== sel.id), links: x.links.filter((lk) => lk.from !== sel.id && lk.to !== sel.id) }));
    else edit((x) => ({ ...x, links: x.links.filter((lk) => lk.id !== sel.id) }));
    setSel(null);
  };
  const exportSvg = (png: boolean) => {
    const el = svg.current;
    if (!el) return;
    const clone = el.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.insertAdjacentHTML("afterbegin", `<rect width="100%" height="100%" fill="#0b1018"/><style>text{font:12px sans-serif;fill:#dbe7f5}.ab-node rect{fill:#0f1a29;stroke:#4a6688}.ab-link{stroke:#6fb3ff;fill:none}.ab-link.async{stroke-dasharray:6 6}.ab-proto{fill:#8aa0b8;font-size:10px}</style>`);
    const text = new XMLSerializer().serializeToString(clone);
    if (!png) return download(`${d.name}.svg`, new Blob([text], { type: "image/svg+xml" }));
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = W * 2;
      cv.height = H * 2;
      const ctx = cv.getContext("2d")!;
      ctx.scale(2, 2);
      ctx.drawImage(img, 0, 0, W, H);
      cv.toBlob((b) => b && download(`${d.name}.png`, b), "image/png");
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  };
  const importJson = async (f: File | undefined) => {
    if (!f) return;
    try {
      const x = JSON.parse(await f.text()) as Diagram;
      if (!Array.isArray(x.comps) || !Array.isArray(x.links)) throw new Error("not a diagram");
      setD({ ...x, id: newId("d") });
      setSaved(false);
    } catch (e) {
      alert(`${t("apistudio.importFailed")}: ${(e as Error).message}`);
    }
  };

  const selComp = sel?.type === "comp" ? d.comps.find((c) => c.id === sel.id) : undefined;
  const selLink = sel?.type === "link" ? d.links.find((lk) => lk.id === sel.id) : undefined;
  const tmpl = TEMPLATES.find((x) => x.id === d.template);
  const simEdges = sim ? new Set(sim.slice(0, p.index + 1).map((id, i, arr) => (i ? `${arr[i - 1]}>${id}` : ""))) : null;
  const warnIds = new Set(warnings.filter((w) => w.level === "warn").flatMap((w) => w.ids));

  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.archbuilder.title")}</h1>
        <p className="muted">{t("archbuilder.intro")}</p>
      </header>
      <div className="lab-toolbar">
        <input className="lab-input" value={d.name} onChange={(e) => (setD({ ...d, name: e.target.value }), setSaved(false))} aria-label={t("lab.name")} />
        <button type="button" className={`btn${saved ? "" : " primary"}`} onClick={save}>
          {saved ? `✓ ${t("archbuilder.saved")}` : t("lab.save")}
        </button>
        <select className="lab-select" value="" onChange={(e) => e.target.value && (setD({ ...d, ...fromTemplate(e.target.value) }), setSaved(false), setSel(null), setSim(null))} aria-label={t("archbuilder.template")}>
          <option value="">{t("archbuilder.template")}…</option>
          {TEMPLATES.map((x) => (
            <option key={x.id} value={x.id}>
              {tx(x.name)}
            </option>
          ))}
        </select>
        <select className="lab-select" value="" onChange={(e) => {
          const x = all.find((y) => y.id === e.target.value);
          if (x) (setD(structuredClone(x)), setCurId(x.id), setSaved(true), setSel(null));
        }} aria-label={t("archbuilder.open")}>
          <option value="">{t("archbuilder.open")} ({all.length})…</option>
          {all.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <button type="button" className="btn" onClick={() => (setD(blank()), setSel(null), setSaved(false))}>
          {t("archbuilder.new")}
        </button>
        <button type="button" className={`btn${connectMode ? " primary" : ""}`} onClick={() => (setConnectMode(!connectMode), setConnectFrom(null))} aria-pressed={connectMode}>
          🔗 {t("archbuilder.connect")}
        </button>
        <button type="button" className="btn" onClick={() => exportSvg(false)}>
          ⬇ SVG
        </button>
        <button type="button" className="btn" onClick={() => exportSvg(true)}>
          ⬇ PNG
        </button>
        <button type="button" className="btn" onClick={() => download(`${d.name}.json`, new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }))}>
          ⬇ JSON
        </button>
        <label className="btn">
          ⬆ JSON
          <input type="file" accept=".json" hidden onChange={(e) => importJson(e.target.files?.[0])} />
        </label>
      </div>
      {connectMode && <p className="small lab-feedback">{connectFrom ? t("archbuilder.pickTarget") : t("archbuilder.pickSource")}</p>}
      <div className="ab-layout">
        <aside className="card ab-palette" aria-label={t("archbuilder.palette")}>
          {(["client", "edge", "app", "data", "ops"] as const).map((tier) => (
            <div key={tier}>
              <div className="lab-section-title">{t(`archbuilder.tier.${tier}`)}</div>
              {KINDS.filter((k) => KIND_INFO[k].tier === tier).map((k) => (
                <button key={k} type="button" className="ab-pal-item" draggable onDragStart={(e) => e.dataTransfer.setData("text/x-comp", k)} onClick={() => add(k)} title={tx(KIND_INFO[k].tip)}>
                  <span aria-hidden="true">{KIND_INFO[k].icon}</span> {tx(KIND_INFO[k].label)}
                </button>
              ))}
            </div>
          ))}
        </aside>
        <div className="ab-canvas holo" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
          <svg ref={svg} viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerDown={() => (setSel(null), setConnectFrom(null))} role="img" aria-label={d.name}>
            <defs>
              <marker id="ab-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#6fb3ff" />
              </marker>
              <pattern id="ab-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M20 0 L0 0 0 20" fill="none" stroke="#1a2738" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={W} height={H} fill="url(#ab-grid)" />
            {d.links.map((lk) => {
              const a = d.comps.find((c) => c.id === lk.from), b = d.comps.find((c) => c.id === lk.to);
              if (!a || !b) return null;
              const [x1, y1, x2, y2] = edgePoints(a, b);
              const on = sel?.id === lk.id || simEdges?.has(`${lk.from}>${lk.to}`);
              return (
                <g key={lk.id} onPointerDown={(e) => (e.stopPropagation(), setSel({ type: "link", id: lk.id }))} className="ab-link-g">
                  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={12} />
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className={`ab-link${lk.async ? " async" : ""}${on ? " on holo-flow" : ""}`} markerEnd="url(#ab-arrow)" />
                  <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" className="ab-proto">
                    {lk.protocol}
                    {lk.label ? ` · ${lk.label}` : ""}
                  </text>
                </g>
              );
            })}
            {d.comps.map((c) => {
              const on = sel?.id === c.id || connectFrom === c.id || (sim && sim.slice(0, p.index + 1).includes(c.id));
              return (
                <g key={c.id} className={`ab-node${on ? " on" : ""}${warnIds.has(c.id) ? " warn" : ""}`} transform={`translate(${c.x} ${c.y})`} onPointerDown={(e) => onNodeDown(e, c)} data-node tabIndex={0} role="button" aria-label={c.name}>
                  <rect width={NW} height={NH} rx={10} />
                  <text x={12} y={22} className="ab-icon">
                    {KIND_INFO[c.kind].icon}
                  </text>
                  <text x={36} y={22} className="ab-name">
                    {c.name.length > 15 ? `${c.name.slice(0, 14)}…` : c.name}
                  </text>
                  <text x={36} y={40} className="ab-tech">
                    {c.tech || tx(KIND_INFO[c.kind].label)}
                  </text>
                </g>
              );
            })}
          </svg>
          {!d.comps.length && <p className="ab-empty">{t("archbuilder.emptyCanvas")}</p>}
        </div>
        <aside className="card ab-props">
          {selComp && (
            <div className="form-grid">
              <h3 className="lab-section-title">
                {KIND_INFO[selComp.kind].icon} {tx(KIND_INFO[selComp.kind].label)}
              </h3>
              <p className="small muted">{tx(KIND_INFO[selComp.kind].tip)}</p>
              <label className="small">
                {t("lab.name")}
                <input className="lab-input" value={selComp.name} onChange={(e) => edit((x) => ({ ...x, comps: x.comps.map((c) => (c.id === selComp.id ? { ...c, name: e.target.value } : c)) }))} />
              </label>
              <label className="small">
                {t("archbuilder.tech")}
                <input className="lab-input" value={selComp.tech} placeholder="PostgreSQL, Node.js…" onChange={(e) => edit((x) => ({ ...x, comps: x.comps.map((c) => (c.id === selComp.id ? { ...c, tech: e.target.value } : c)) }))} />
              </label>
              <label className="small">
                {t("archbuilder.notes")}
                <textarea className="lab-textarea" rows={3} value={selComp.notes} onChange={(e) => edit((x) => ({ ...x, comps: x.comps.map((c) => (c.id === selComp.id ? { ...c, notes: e.target.value } : c)) }))} />
              </label>
              <div className="row wrap">
                <button type="button" className="btn" onClick={() => (setSim(requestPath(d, selComp.id)), p.reset(), setTimeout(p.play, 50))}>
                  ▶ {t("archbuilder.simulate")}
                </button>
                <button type="button" className="btn" onClick={remove}>
                  {t("lab.delete")}
                </button>
              </div>
            </div>
          )}
          {selLink && (
            <div className="form-grid">
              <h3 className="lab-section-title">{t("archbuilder.connection")}</h3>
              <label className="small">
                {t("archbuilder.protocol")}
                <select className="lab-select" value={selLink.protocol} onChange={(e) => edit((x) => ({ ...x, links: x.links.map((lk) => (lk.id === selLink.id ? { ...lk, protocol: e.target.value as Protocol } : lk)) }))}>
                  {PROTOCOLS.map((pr) => (
                    <option key={pr}>{pr}</option>
                  ))}
                </select>
              </label>
              <label className="small">
                {t("archbuilder.label")}
                <input className="lab-input" value={selLink.label} onChange={(e) => edit((x) => ({ ...x, links: x.links.map((lk) => (lk.id === selLink.id ? { ...lk, label: e.target.value } : lk)) }))} />
              </label>
              <label className="small">
                <input type="checkbox" checked={selLink.async} onChange={(e) => edit((x) => ({ ...x, links: x.links.map((lk) => (lk.id === selLink.id ? { ...lk, async: e.target.checked } : lk)) }))} /> {t("archbuilder.async")}
              </label>
              <p className="small muted">{t(`archbuilder.proto.${protoKey(selLink.protocol)}`)}</p>
              <button type="button" className="btn" onClick={remove}>
                {t("lab.delete")}
              </button>
            </div>
          )}
          {!sel && tmpl && (
            <div>
              <h3 className="lab-section-title">{tx(tmpl.name)}</h3>
              <p className="small">{tx(tmpl.why)}</p>
              <p className="small ok-text">+ {tmpl.pros.map(tx).join(" · ")}</p>
              <p className="small err-text">− {tmpl.cons.map(tx).join(" · ")}</p>
            </div>
          )}
          {!sel && !tmpl && <p className="small muted">{t("archbuilder.selectHint")}</p>}
          <h3 className="lab-section-title">{t("archbuilder.review")}</h3>
          {warnings.length ? (
            <ul className="ab-warn">
              {warnings.map((w, i) => (
                <li key={i} className={w.level}>
                  {w.level === "warn" ? "⚠ " : "💡 "}
                  {tx(w.text)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="small ok-text">✓ {t("archbuilder.noIssues")}</p>
          )}
        </aside>
      </div>
      {sim && sim.length > 1 && (
        <div className="card mt">
          <h3 className="lab-section-title">{t("archbuilder.simTitle")}</h3>
          <p className="small lab-mono">{sim.map((id) => d.comps.find((c) => c.id === id)?.name).join(" → ")}</p>
          <PlayerBar p={p} />
        </div>
      )}
    </section>
  );
}

function protoKey(p: Protocol) {
  return p.replace(/[^a-zA-Z]/g, "").toLowerCase();
}
function edgePoints(a: Comp, b: Comp): [number, number, number, number] {
  const ax = a.x + NW / 2, ay = a.y + NH / 2, bx = b.x + NW / 2, by = b.y + NH / 2;
  const clip = (cx: number, cy: number, tx: number, ty: number) => {
    const dx = tx - cx, dy = ty - cy;
    const s = Math.min(Math.abs((NW / 2 + 4) / (dx || 1e-9)), Math.abs((NH / 2 + 4) / (dy || 1e-9)));
    return [cx + dx * s, cy + dy * s];
  };
  const [x1, y1] = clip(ax, ay, bx, by);
  const [x2, y2] = clip(bx, by, ax, ay);
  return [x1, y1, x2, y2];
}
function download(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export type { Link };
