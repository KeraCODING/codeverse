import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { useRouteParams, navigate } from "../../app/router";
import { PanZoom, boundsOf } from "../../ui/graph/PanZoom";
import { layered } from "../../ui/graph/layout";
import { EDGES, TOPICS, learningPath, topic, type Galaxy, type TopicKind } from "./topics";
import { useTopicProgress } from "./progress";
import { TopicPanel } from "./TopicPanel";
import "./knowledge.css";

const GALAXIES: Galaxy[] = ["foundations", "web", "backend", "data", "mobile", "systems", "infra", "games"];
const KINDS: TopicKind[] = ["concept", "language", "technology", "field"];

export default function KnowledgePage() {
  const { t } = useI18n();
  useActivity("knowledge", "graph", t("module.knowledge.title"), "#/knowledge");
  const [param] = useRouteParams();
  const sel = topic(param) ? param : null;
  const setSel = (id: string | null) => navigate(id ? `knowledge/${id}` : "knowledge");
  const [q, setQ] = useState("");
  const [gal, setGal] = useState<Galaxy | "all">("all");
  const [kinds, setKinds] = useState<TopicKind[]>(KINDS);
  const { progress, learned, toggle } = useTopicProgress();

  const visible = useMemo(() => TOPICS.filter((x) => (gal === "all" || x.galaxy === gal) && kinds.includes(x.kind)), [gal, kinds]);
  const ids = new Set(visible.map((x) => x.id));
  const edges = EDGES.filter(([a, b]) => ids.has(a) && ids.has(b));
  const pos = useMemo(() => layered([...ids], edges.filter((e) => e[2] === "prereq").map(([from, to]) => ({ from, to })), { dx: 150, dy: 100 }), [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const bounds = boundsOf([...pos.values()], 80);
  const path = sel ? new Set(learningPath(sel)) : null;
  const match = q.trim().toLowerCase();
  const total = TOPICS.length;
  const done = TOPICS.filter((x) => (progress.get(x.id) ?? 0) >= 1).length;

  return (
    <section className="page kg" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.knowledge.title")}</h1>
        <p className="muted">{t("knowledge.intro")}</p>
        <p className="small">{t("knowledge.summary", { done, total })}</p>
      </header>
      <div className="lab-toolbar">
        <input className="lab-input" type="search" placeholder={t("lab.search")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("lab.search")} />
        <select className="lab-select" value={gal} onChange={(e) => setGal(e.target.value as Galaxy | "all")} aria-label={t("knowledge.area")}>
          <option value="all">{t("lab.all")}</option>
          {GALAXIES.map((g) => (
            <option key={g} value={g}>
              {t(`knowledge.galaxy.${g}`)}
            </option>
          ))}
        </select>
        {KINDS.map((k) => (
          <label key={k} className="small">
            <input type="checkbox" checked={kinds.includes(k)} onChange={(e) => setKinds((ks) => (e.target.checked ? [...ks, k] : ks.filter((x) => x !== k)))} /> {t(`knowledge.kind.${k}`)}
          </label>
        ))}
      </div>
      <div className="lab-grid">
        <PanZoom width={900} height={620} bounds={bounds} label={t("module.knowledge.title")} onBackgroundClick={() => setSel(null)}>
          <defs>
            <marker id="kg-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--muted)" />
            </marker>
          </defs>
          {edges.map(([a, b, r], i) => {
            const p1 = pos.get(a), p2 = pos.get(b);
            if (!p1 || !p2) return null;
            const hi = path && path.has(a) && path.has(b) && r === "prereq";
            const near = sel && (a === sel || b === sel);
            return <path key={i} d={`M${p1.x},${p1.y + 18} C${p1.x},${(p1.y + p2.y) / 2} ${p2.x},${(p1.y + p2.y) / 2} ${p2.x},${p2.y - 18}`} className={`g-edge${hi || near ? " hi" : ""}${sel && !hi && !near ? " dim" : ""}${r === "related" ? " kg-rel" : ""}`} markerEnd={r === "prereq" ? "url(#kg-arrow)" : undefined} />;
          })}
          {visible.map((x) => {
            const p = pos.get(x.id)!;
            const pr = progress.get(x.id) ?? 0;
            const dim = (match && !x.name.toLowerCase().includes(match)) || (path && !path.has(x.id) && sel !== x.id);
            const w = Math.max(96, x.name.length * 7 + 28);
            return (
              <g key={x.id} className={`g-node kg-node k-${x.kind}${sel === x.id ? " sel" : ""}${pr >= 1 ? " done" : ""}${dim ? " dim" : ""}`} data-node tabIndex={0} role="button" aria-label={`${x.name}, ${Math.round(pr * 100)}%`} onClick={() => setSel(x.id)} onKeyDown={(e) => e.key === "Enter" && setSel(x.id)}>
                <rect x={p.x - w / 2} y={p.y - 17} width={w} height={34} rx={x.kind === "field" ? 17 : x.kind === "concept" ? 4 : 9} />
                {pr > 0 && <rect x={p.x - w / 2} y={p.y + 13} width={w * pr} height={4} rx={2} className="kg-progress" />}
                <text x={p.x} y={p.y + 4} textAnchor="middle">
                  {pr >= 1 ? "✓ " : ""}
                  {x.name}
                </text>
              </g>
            );
          })}
        </PanZoom>
        <div className="card">
          {sel ? (
            <TopicPanel t={topic(sel)!} progress={progress} learned={learned} toggle={toggle} onSelect={setSel} />
          ) : (
            <div>
              <h2 className="kg-title">{t("knowledge.howTo")}</h2>
              <p className="small">{t("knowledge.howToText")}</p>
              <div className="kg-legend small">
                {KINDS.map((k) => (
                  <span key={k} className={`kg-leg k-${k}`}>
                    {t(`knowledge.kind.${k}`)}
                  </span>
                ))}
              </div>
              <h3 className="lab-section-title">{t("knowledge.suggested")}</h3>
              <div className="chips">
                {["frontend", "backend", "fullstack", "ai", "mobile", "devops", "gamedev", "os"].map((id) => (
                  <button key={id} type="button" className="kg-chip" onClick={() => setSel(id)}>
                    {topic(id)!.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
