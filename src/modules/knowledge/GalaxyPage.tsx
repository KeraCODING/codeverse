import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { PanZoom } from "../../ui/graph/PanZoom";
import { rng } from "../../ui/graph/layout";
import { EDGES, TOPICS, prereqsOf, topic, unlocksOf, type Galaxy } from "./topics";
import { useTopicProgress } from "./progress";
import { TopicPanel } from "./TopicPanel";
import "./knowledge.css";

const GALAXIES: Galaxy[] = ["foundations", "web", "backend", "data", "mobile", "systems", "infra", "games"];
const COLORS: Record<Galaxy, string> = { foundations: "#e2b86b", web: "#6fb3ff", backend: "#7fe0c4", data: "#d68aa8", mobile: "#a99bf0", systems: "#f08f6a", infra: "#8fd1ff", games: "#c9e27a" };

export default function GalaxyPage() {
  const { t } = useI18n();
  useActivity("galaxy", "main", t("module.galaxy.title"), "#/galaxy");
  const [sel, setSel] = useState<string | null>(null);
  const [only, setOnly] = useState<Galaxy | null>(null);
  const { progress, learned, toggle } = useTopicProgress();

  const layout = useMemo(() => {
    const pos = new Map<string, { x: number; y: number; r: number }>();
    const centers = new Map<Galaxy, { x: number; y: number }>();
    GALAXIES.forEach((g, i) => {
      const a = (i / GALAXIES.length) * Math.PI * 2 - Math.PI / 2;
      const c = { x: Math.cos(a) * 620, y: Math.sin(a) * 470 };
      centers.set(g, c);
      const members = TOPICS.filter((x) => x.galaxy === g);
      const byLevel = new Map<number, typeof members>();
      for (const m of members) byLevel.set(m.level, [...(byLevel.get(m.level) ?? []), m]);
      for (const [level, list] of byLevel) {
        const ring = 70 + level * 48;
        list.forEach((m, k) => {
          const ang = (k / list.length) * Math.PI * 2 + level * 0.7 + i;
          const degree = EDGES.filter((e) => e[0] === m.id || e[1] === m.id).length;
          pos.set(m.id, { x: c.x + Math.cos(ang) * ring, y: c.y + Math.sin(ang) * ring, r: 9 + Math.min(10, degree * 1.6) });
        });
      }
    });
    const rand = rng(42);
    const stars = Array.from({ length: 260 }, () => ({ x: (rand() - 0.5) * 2200, y: (rand() - 0.5) * 1700, r: rand() * 1.4 + 0.2, o: rand() * 0.7 + 0.2 }));
    return { pos, centers, stars };
  }, []);

  const near = sel ? new Set([sel, ...prereqsOf(sel), ...unlocksOf(sel)]) : null;
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.galaxy.title")}</h1>
        <p className="muted">{t("galaxy.intro")}</p>
      </header>
      <div className="lab-toolbar">
        <button type="button" className={`btn${only === null ? " primary" : ""}`} onClick={() => setOnly(null)}>
          {t("lab.all")}
        </button>
        {GALAXIES.map((g) => (
          <button key={g} type="button" className={`btn gx-filter${only === g ? " primary" : ""}`} onClick={() => setOnly(only === g ? null : g)}>
            <i style={{ background: COLORS[g] }} /> {t(`knowledge.galaxy.${g}`)}
          </button>
        ))}
      </div>
      <div className="lab-grid">
        <PanZoom width={900} height={680} bounds={{ minX: -1000, minY: -760, maxX: 1000, maxY: 760 }} label={t("module.galaxy.title")} className="holo gx" onBackgroundClick={() => setSel(null)}>
          {layout.stars.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#cfe3ff" opacity={s.o} />
          ))}
          <circle cx={0} cy={0} r={34} className="gx-core" />
          <text x={0} y={5} textAnchor="middle" className="gx-core-label">
            {t("galaxy.you")}
          </text>
          {GALAXIES.map((g) => {
            const c = layout.centers.get(g)!;
            const dim = only && only !== g;
            return (
              <g key={g} opacity={dim ? 0.18 : 1}>
                <line x1={0} y1={0} x2={c.x} y2={c.y} stroke={COLORS[g]} strokeOpacity={0.15} strokeDasharray="4 8" />
                {[1, 2, 3, 4].map((lv) => (
                  <circle key={lv} cx={c.x} cy={c.y} r={70 + lv * 48} fill="none" stroke={COLORS[g]} strokeOpacity={0.12} />
                ))}
                <circle cx={c.x} cy={c.y} r={26} fill={COLORS[g]} opacity={0.85} className="gx-sun" />
                <text x={c.x} y={c.y + 46} textAnchor="middle" className="gx-sun-label">
                  {t(`knowledge.galaxy.${g}`)}
                </text>
              </g>
            );
          })}
          {sel &&
            EDGES.filter(([a, b]) => a === sel || b === sel).map(([a, b, r], i) => {
              const p1 = layout.pos.get(a)!, p2 = layout.pos.get(b)!;
              return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className={`holo-edge on${r === "prereq" ? " holo-flow" : ""}`} />;
            })}
          {TOPICS.map((x) => {
            const p = layout.pos.get(x.id)!;
            const pr = progress.get(x.id) ?? 0;
            const dim = (only && only !== x.galaxy) || (near && !near.has(x.id));
            const circ = 2 * Math.PI * (p.r + 5);
            return (
              <g key={x.id} className="gx-planet" data-node tabIndex={0} role="button" aria-label={`${x.name}, ${Math.round(pr * 100)}%`} opacity={dim ? 0.2 : 1} onClick={() => setSel(x.id)} onKeyDown={(e) => e.key === "Enter" && setSel(x.id)}>
                <circle cx={p.x} cy={p.y} r={p.r} fill={COLORS[x.galaxy]} opacity={x.kind === "field" ? 0.95 : 0.75} className={sel === x.id ? "gx-sel" : undefined} />
                <circle cx={p.x} cy={p.y} r={p.r + 5} fill="none" stroke="#ffffff22" strokeWidth={2.5} />
                {pr > 0 && <circle cx={p.x} cy={p.y} r={p.r + 5} fill="none" stroke="#7fe0c4" strokeWidth={2.5} strokeDasharray={`${circ * pr} ${circ}`} transform={`rotate(-90 ${p.x} ${p.y})`} />}
                <text x={p.x} y={p.y + p.r + 17} textAnchor="middle" className="gx-label">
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
            <>
              <h2 className="kg-title">{t("galaxy.howTo")}</h2>
              <p className="small">{t("galaxy.howToText")}</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
