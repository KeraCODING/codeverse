import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { notify, useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { PROJECTS, RETRO, ROLES, type Challenge, type Role } from "./content";
import {
  COLUMNS, SPRINTS, SPRINT_DAYS, WIP_LIMIT, applyRetro, canPlan, dailyCapacity, evaluate, grade, hash01, isMine, newGame, nextDay, plannedPoints, projectOf, solve, startSprint, startTask, taskOf, type Game, type LogEntry,
} from "./engine";
import "./company.css";

const TYPE_ICON = { feature: "✨", bug: "🐞", review: "🔍", test: "🧪", release: "🚀", plan: "🗺️" } as const;

export default function CompanyPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  useActivity("company", "main", t("module.company.title"), "#/company");
  const [game, setGame] = useLocalState<Game | null>("cv.company.game", null);
  const [pick, setPick] = useState<{ project: string; role: Role }>({ project: PROJECTS[0].id, role: "developer" });
  const [plan, setPlan] = useState<string[]>([]);
  const [working, setWorking] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  if (!game) {
    return (
      <section className="page" aria-labelledby="page-title">
        <header className="page-head">
          <h1 id="page-title">{t("module.company.title")}</h1>
          <p className="muted">{t("company.intro")}</p>
        </header>
        <h2 className="lab-section-title">{t("company.chooseProject")}</h2>
        <div className="lab-grid-3">
          {PROJECTS.map((p) => (
            <button key={p.id} type="button" className={`card co-pick${pick.project === p.id ? " sel" : ""}`} onClick={() => setPick({ ...pick, project: p.id })} aria-pressed={pick.project === p.id}>
              <strong>{tx(p.name)}</strong>
              <span className="small muted">{tx(p.pitch)}</span>
              <span className="small lab-mono">{p.stack}</span>
            </button>
          ))}
        </div>
        <h2 className="lab-section-title mt">{t("company.chooseRole")}</h2>
        <div className="lab-grid-3 co-roles">
          {(Object.keys(ROLES) as Role[]).map((r) => (
            <button key={r} type="button" className={`card co-pick${pick.role === r ? " sel" : ""}`} onClick={() => setPick({ ...pick, role: r })} aria-pressed={pick.role === r}>
              <strong>{ROLES[r].icon} {tx(ROLES[r].name)}</strong>
              <span className="small muted">{tx(ROLES[r].job)}</span>
            </button>
          ))}
        </div>
        <div className="lab-explain mt">{t("company.howItWorks")}</div>
        <button type="button" className="btn primary mt" onClick={() => (setGame(newGame(pick.project, pick.role)), setPlan([]))}>
          {t("company.start")}
        </button>
      </section>
    );
  }

  const g = game;
  const p = projectOf(g);
  const logText = (e: LogEntry) => {
    const [kind, a, b] = e.text.split(":");
    const name = (id: string) => tx(taskOf(g, id).title);
    switch (kind) {
      case "plan": return t("company.log.plan", { n: a, pts: b });
      case "solved": return t("company.log.solved", { task: name(a), pct: b });
      case "bounced": return t("company.log.bounced", { task: name(a) });
      case "done": return t("company.log.done", { task: name(a) });
      case "reviewed": return t("company.log.reviewed", { task: name(a) });
      case "teamDone": return t("company.log.teamDone", { task: name(a) });
      case "teamStart": return t("company.log.teamStart", { task: name(a) });
      case "retro": return t("company.log.retro", { what: tx(RETRO.find((r) => r.id === a)!.text) });
      case "event": {
        const ev = p.events.find((x) => `${x.sprint}-${x.day}` === `${a}`);
        return ev ? `⚡ ${tx(ev.text)}` : e.text;
      }
      default: return e.text;
    }
  };
  const update = (next: Game) => {
    const fresh = next.log.slice(g.log.length).filter((e) => e.text.startsWith("event:"));
    fresh.forEach((e) => notify({ title: t("module.company.title"), body: logText(e), href: "#/company" }));
    if (next.phase === "finished" && g.phase !== "finished") notify({ title: t("module.company.title"), body: t("company.finishedNote", { grade: evaluate(next).grade }), href: "#/company" });
    setGame(next);
  };
  const begin = (id: string) => {
    const r = startTask(g, id);
    setMsg(r.error ? t(`company.err.${r.error}`, { n: WIP_LIMIT }) : "");
    if (!r.error) update(r.game);
  };

  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.company.title")}</h1>
        <p className="muted">
          {tx(p.name)} · {ROLES[g.role].icon} {tx(ROLES[g.role].name)} · <span className="lab-mono">{p.stack}</span>
        </p>
      </header>
      <div className="lab-toolbar">
        <div className="lab-stat"><strong>{g.sprint}/{SPRINTS}</strong><span>{t("company.sprint")}</span></div>
        <div className="lab-stat"><strong>{Math.min(g.day, SPRINT_DAYS)}/{SPRINT_DAYS}</strong><span>{t("company.day")}</span></div>
        <div className="lab-stat"><strong>{g.capacity}</strong><span>{t("company.capacity")}</span></div>
        <div className="lab-stat"><strong>{dailyCapacity(g)}</strong><span>{t("company.teamPerDay")}</span></div>
        <span className="grow" />
        <button type="button" className="btn" onClick={() => confirm(t("company.confirmRestart")) && (setGame(null), setWorking(null))}>
          {t("company.restart")}
        </button>
      </div>

      {g.phase === "planning" && (
        <div className="card">
          <h2 className="lab-section-title">{t("company.planning", { n: g.sprint })}</h2>
          <p className="small muted">{t("company.planningHelp")}</p>
          <ul className="co-backlog">
            {g.cards.filter((c) => c.col === "backlog").map((c) => {
              const tk = taskOf(g, c.id);
              const set = new Set(plan);
              const ok = canPlan(g, c.id, set) || set.has(c.id);
              return (
                <li key={c.id}>
                  <label className={ok ? "" : "muted"}>
                    <input type="checkbox" disabled={!ok} checked={set.has(c.id)} onChange={(e) => setPlan(e.target.checked ? [...plan, c.id] : plan.filter((x) => x !== c.id && !(taskOf(g, x).dependsOn ?? []).includes(c.id)))} />
                    {TYPE_ICON[tk.type]} {tx(tk.title)} <span className="lab-pill">{tk.points} {t("company.pts")}</span> <span className="small muted">{ROLES[tk.role].icon}</span>
                    {!ok && <span className="small"> — {t("company.needs")}: {(tk.dependsOn ?? []).map((d) => tx(taskOf(g, d).title)).join(", ")}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
          {(() => {
            const pts = plannedPoints(g, plan);
            return (
              <div className="row wrap">
                <span className={`lab-pill ${pts > g.capacity ? "bad" : pts ? "ok" : ""}`}>
                  {t("company.planned", { pts, cap: g.capacity })}
                </span>
                {pts > g.capacity && <span className="small warn-text">{t("company.overcommit")}</span>}
                <button type="button" className="btn primary" disabled={!plan.length} onClick={() => (update(startSprint(g, plan)), setPlan([]))}>
                  {t("company.startSprint")}
                </button>
              </div>
            );
          })()}
        </div>
      )}

      {g.phase === "running" && (
        <>
          <div className="row wrap mt">
            <button type="button" className="btn primary" onClick={() => (update(nextDay(g)), setMsg(""))}>
              ☀ {t("company.nextDay")}
            </button>
            <span className="small muted">{t("company.yourTasks")}</span>
            {msg && <span className="small err-text">{msg}</span>}
          </div>
          <div className="co-board" role="list">
            {COLUMNS.map((col) => (
              <div key={col} className="co-col" role="listitem">
                <div className="co-col-head">
                  {t(`company.col.${col}`)} <span className="muted">{g.cards.filter((c) => c.col === col).length}</span>
                </div>
                {g.cards.filter((c) => c.col === col).map((c) => {
                  const tk = taskOf(g, c.id);
                  const mine = isMine(g, c.id);
                  return (
                    <article key={c.id} className={`co-card${mine ? " mine" : ""}${tk.unplanned ? " unplanned" : ""}`}>
                      <div className="small">{TYPE_ICON[tk.type]} {tx(tk.title)}</div>
                      <div className="co-meta small muted">
                        <span>{ROLES[tk.role].icon} {mine ? t("company.you") : t("company.team")}</span>
                        <span>{tk.points} {t("company.pts")}</span>
                        {c.quality > 0 && <span title={t("company.quality")}>◆ {Math.min(100, c.quality)}%</span>}
                      </div>
                      {col === "doing" && <div className="co-bar"><i style={{ width: `${(c.done / tk.points) * 100}%` }} /></div>}
                      {mine && col === "todo" && <button type="button" className="btn small" onClick={() => begin(c.id)}>{t("company.startTask")}</button>}
                      {mine && col === "doing" && <button type="button" className="btn small primary" onClick={() => setWorking(c.id)}>{t("company.work")}</button>}
                    </article>
                  );
                })}
              </div>
            ))}
          </div>
        </>
      )}

      {working && g.phase === "running" && (
        <ChallengePanel key={working} challenge={taskOf(g, working).challenge} title={tx(taskOf(g, working).title)} desc={tx(taskOf(g, working).desc)} seed={working} onDone={(score) => (update(solve(g, working, score)), setWorking(null))} onClose={() => setWorking(null)} />
      )}

      {g.phase === "retro" && (
        <div className="card">
          <h2 className="lab-section-title">{t("company.retro", { n: g.sprint })}</h2>
          <p>{t("company.sprintResult", { committed: g.committed[g.sprint - 1] ?? 0, delivered: g.delivered[g.sprint - 1] ?? 0 })}</p>
          <p className="small muted">{t("company.retroHelp")}</p>
          <div className="row wrap">
            {RETRO.map((r) => (
              <button key={r.id} type="button" className="btn" onClick={() => update(applyRetro(g, r.id))}>
                {tx(r.text)}
              </button>
            ))}
          </div>
        </div>
      )}

      {g.phase === "finished" && <Report g={g} />}

      <details className="card mt" open={g.phase !== "planning"}>
        <summary className="lab-section-title">{t("company.journal")}</summary>
        <ol className="co-log">
          {[...g.log].reverse().slice(0, 40).map((e, i) => (
            <li key={i} className={e.tone}>
              <span className="muted lab-mono">S{e.sprint}·D{e.day}</span> {logText(e)}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

function Report({ g }: { g: Game }) {
  const { t } = useI18n();
  const ev = evaluate(g);
  const rows: [string, number][] = [["delivery", ev.delivery], ["quality", ev.quality], ["skill", ev.skill], ["predictability", ev.predictability]];
  return (
    <div className="card">
      <h2 className="lab-section-title">{t("company.report")}</h2>
      <div className="co-grade" data-grade={ev.grade}>{ev.grade}</div>
      <p className="center">{t("company.totalScore", { n: ev.total })}</p>
      {rows.map(([k, v]) => (
        <div key={k} className="co-score">
          <span>{t(`company.score.${k}`)}</span>
          <div className="co-bar"><i style={{ width: `${v}%` }} /></div>
          <strong>{v}</strong>
        </div>
      ))}
      <p className="small muted mt">{t(`company.advice.${ev.skill < 70 ? "skill" : ev.quality < 70 ? "quality" : ev.delivery < 80 ? "delivery" : "great"}`)}</p>
    </div>
  );
}

function ChallengePanel({ challenge: c, title, desc, seed, onDone, onClose }: { challenge: Challenge; title: string; desc: string; seed: string; onDone: (score: number) => void; onClose: () => void }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const [choice, setChoice] = useState<number | null>(null);
  const [multi, setMulti] = useState<number[]>([]);
  const initialOrder = useMemo(() => (c.kind === "order" ? c.steps.map((_, i) => i).sort((a, b) => hash01(`${seed}${a}`) - hash01(`${seed}${b}`)) : []), [c, seed]);
  const [order, setOrder] = useState(initialOrder);
  const [score, setScore] = useState<number | null>(null);
  const answer = c.kind === "choice" ? choice ?? -1 : c.kind === "multi" ? multi : order;
  const swap = (i: number, j: number) => {
    if (j < 0 || j >= order.length) return;
    const o = [...order];
    [o[i], o[j]] = [o[j], o[i]];
    setOrder(o);
  };
  return (
    <div className="card co-challenge" role="dialog" aria-label={title}>
      <div className="row">
        <h2 className="lab-section-title grow">{title}</h2>
        <button type="button" className="btn small" onClick={onClose}>✕</button>
      </div>
      <p className="small muted">{desc}</p>
      <p><strong>{tx(c.prompt)}</strong></p>
      {"code" in c && c.code && <pre className="trace-code">{c.code}</pre>}
      {c.kind === "choice" && c.options.map((o, i) => (
        <label key={i} className={`co-opt${score !== null && i === c.answer ? " right" : ""}${score !== null && choice === i && i !== c.answer ? " wrong" : ""}`}>
          <input type="radio" name="co" disabled={score !== null} checked={choice === i} onChange={() => setChoice(i)} /> {tx(o)}
        </label>
      ))}
      {c.kind === "multi" && c.options.map((o, i) => (
        <label key={i} className={`co-opt${score !== null && c.answers.includes(i) ? " right" : ""}${score !== null && multi.includes(i) && !c.answers.includes(i) ? " wrong" : ""}`}>
          <input type="checkbox" disabled={score !== null} checked={multi.includes(i)} onChange={(e) => setMulti(e.target.checked ? [...multi, i] : multi.filter((x) => x !== i))} /> {tx(o)}
        </label>
      ))}
      {c.kind === "order" && (
        <ol className="co-order">
          {order.map((s, i) => (
            <li key={s} className={score !== null ? (s === i ? "right" : "wrong") : ""}>
              <span className="grow">{tx(c.steps[s])}</span>
              <button type="button" className="btn small" disabled={score !== null} onClick={() => swap(i, i - 1)} aria-label={t("company.up")}>↑</button>
              <button type="button" className="btn small" disabled={score !== null} onClick={() => swap(i, i + 1)} aria-label={t("company.down")}>↓</button>
            </li>
          ))}
        </ol>
      )}
      {score === null ? (
        <button type="button" className="btn primary" disabled={c.kind === "choice" ? choice === null : c.kind === "multi" ? !multi.length : false} onClick={() => setScore(grade(c, answer))}>
          {t("lab.check")}
        </button>
      ) : (
        <>
          <div className={`lab-feedback ${score >= 0.99 ? "ok" : "bad"}`}>
            {score >= 0.99 ? t("lab.correct") : t("company.partial", { n: Math.round(score * 100) })} — {tx(c.explain)}
          </div>
          <button type="button" className="btn primary" onClick={() => onDone(score)}>{t("company.submitWork")}</button>
        </>
      )}
    </div>
  );
}
