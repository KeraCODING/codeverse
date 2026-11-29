import { useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { navigate, useRouteParams } from "../../app/router";
import { useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { COMMANDS, SCENARIOS, runCommand, score, series, type Metric, type Scenario } from "./scenarios";
import "./incidents.css";

export default function IncidentsPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  const params = useRouteParams();
  const s = SCENARIOS.find((x) => x.id === params[0]);
  const [best] = useLocalState<Record<string, number>>("cv.incidents.best", {});
  useActivity("incidents", s?.id ?? "list", s ? tx(s.title) : t("module.incidents.title"), s ? `#/incidents/${s.id}` : "#/incidents");
  if (s) return <Incident key={s.id} s={s} />;
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.incidents.title")}</h1>
        <p className="muted">{t("incidents.intro")}</p>
      </header>
      <div className="lab-grid-3">
        {SCENARIOS.map((x) => (
          <button key={x.id} type="button" className="card in-pick" onClick={() => navigate(`/incidents/${x.id}`)}>
            <span className="row">
              <span className={`lab-pill ${x.severity === "SEV1" ? "bad" : "warn"}`}>{x.severity}</span>
              <span className="small muted">{t(`lab.level.${["beginner", "intermediate", "advanced"][x.level - 1]}`)}</span>
              {best[x.id] != null && <span className="lab-pill ok">★ {best[x.id]}</span>}
            </span>
            <strong>{tx(x.title)}</strong>
            <span className="small lab-mono">{x.alert}</span>
          </button>
        ))}
      </div>
      <div className="lab-explain mt">{t("incidents.howTo")}</div>
    </section>
  );
}

type Stage = "investigate" | "diagnose" | "mitigate" | "report" | "result";
const STAGES: Stage[] = ["investigate", "diagnose", "mitigate", "report", "result"];
const FIELDS = ["summary", "impact", "rootCause", "resolution", "prevention"] as const;

function addMinutes(hhmm: string, m: number) {
  const [h, mm] = hhmm.split(":").map(Number);
  const tot = (h * 60 + mm + m) % 1440;
  return `${String(Math.floor(tot / 60)).padStart(2, "0")}:${String(tot % 60).padStart(2, "0")}`;
}

function Incident({ s }: { s: Scenario }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const [, setBest] = useLocalState<Record<string, number>>("cv.incidents.best", {});
  const [stage, setStage] = useState<Stage>("investigate");
  const [minutes, setMinutes] = useState(0);
  const [history, setHistory] = useState<{ at: string; cmd: string; out: string; clue: boolean }[]>([]);
  const [cmd, setCmd] = useState("");
  const [cause, setCause] = useState<number | null>(null);
  const [causeLocked, setCauseLocked] = useState(false);
  const [applied, setApplied] = useState<number[]>([]);
  const [report, setReport] = useState<Record<string, string>>({});
  const termRef = useRef<HTMLDivElement>(null);
  const fixed = applied.some((i) => s.actions[i].kind === "fix");
  const harmful = applied.filter((i) => s.actions[i].kind === "harmful").length;
  const clues = new Set(history.filter((h) => h.clue).map((h) => h.cmd)).size;
  const reportScore = FIELDS.filter((f) => (report[f] ?? "").trim().length >= 15).length / FIELDS.length;
  const total = score(s, { cause: cause === s.cause && causeLocked, fixed, harmful, minutes, clues, report: reportScore });
  const now = addMinutes(s.startedAt, minutes);

  const run = (raw: string) => {
    const c = raw.trim();
    if (!c) return;
    let out: string, clue = false, cost = 0;
    if (c === "help") out = Object.entries(COMMANDS).map(([k, v]) => `${k.padEnd(40)} ${tx(v.help)} (+${v.cost}m)`).join("\n");
    else if (c === "clear") return (setHistory([]), setCmd(""));
    else {
      const r = runCommand(s, c);
      if (!r.known) out = t("incidents.unknownCmd", { cmd: c });
      else ((out = r.output), (clue = r.clue), (cost = r.cost));
    }
    setMinutes((m) => m + cost);
    setHistory((h) => [...h, { at: addMinutes(s.startedAt, minutes + cost), cmd: c, out, clue }]);
    setCmd("");
    setTimeout(() => termRef.current?.scrollTo({ top: 1e6 }), 0);
  };
  const apply = (i: number) => {
    if (applied.includes(i)) return;
    setApplied([...applied, i]);
    setMinutes((m) => m + 5);
  };
  const finish = () => {
    setStage("result");
    setBest((b) => ({ ...b, [s.id]: Math.max(b[s.id] ?? 0, total) }));
  };
  const timeline = [
    `${s.startedAt} ${s.alert}`,
    ...history.filter((h) => h.clue).map((h) => `${h.at} ${t("incidents.evidence")}: ${h.cmd}`),
    ...(causeLocked && cause !== null ? [`${t("incidents.rootCause")}: ${tx(s.causes[cause])}`] : []),
    ...applied.map((i) => `${t("incidents.action")}: ${tx(s.actions[i].text)}`),
  ];
  const markdown = () =>
    `# ${t("incidents.postmortem")}: ${tx(s.title)}\n\n${t("incidents.severity")}: ${s.severity}\n\n## ${t("incidents.timeline")}\n${timeline.map((x) => `- ${x}`).join("\n")}\n\n` +
    FIELDS.map((f) => `## ${t(`incidents.field.${f}`)}\n${report[f] ?? ""}\n`).join("\n");

  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <button type="button" className="btn small" onClick={() => navigate("/incidents")}>← {t("module.incidents.title")}</button>
        <h1 id="page-title">{tx(s.title)}</h1>
      </header>
      <div className={`in-alert ${fixed ? "resolved" : ""}`} role="status">
        <span className="lab-pill bad">{s.severity}</span>
        <span className="lab-mono grow">{fixed ? `✓ ${t("incidents.resolved")}` : `🔔 ${s.alert}`}</span>
        <span className="lab-mono" title={t("incidents.clock")}>⏱ {now} (+{minutes}m)</span>
      </div>
      <ol className="in-steps" aria-label={t("incidents.stages")}>
        {STAGES.map((st, i) => (
          <li key={st} data-state={st === stage ? "now" : STAGES.indexOf(stage) > i ? "done" : "todo"}>{t(`incidents.stage.${st}`)}</li>
        ))}
      </ol>

      <div className="in-layout">
        <div className="in-left">
          <div className="card">
            <h2 className="lab-section-title">{t("incidents.architecture")}</h2>
            <div className="in-arch">
              {s.flow.map((id, i) => {
                const sv = s.services.find((x) => x.id === id)!;
                return (
                  <span key={id} className="in-svc-wrap">
                    {i > 0 && <span className="in-arrow" aria-hidden="true">→</span>}
                    <span className={`in-svc ${fixed ? "ok" : sv.status}`}>{sv.name}</span>
                  </span>
                );
              })}
            </div>
          </div>
          <div className="lab-grid-3 in-metrics">
            {s.metrics.map((m) => <Chart key={m.id} m={m} recovered={fixed} label={tx(m.name)} />)}
          </div>
          <div className="card">
            <h2 className="lab-section-title">{t("incidents.logs")}</h2>
            <table className="lab-table in-logs">
              <tbody>
                {s.logs.map((lg, i) => (
                  <tr key={i} className={lg.level.toLowerCase()}>
                    <td className="lab-mono">{lg.t}</td>
                    <td>{lg.svc}</td>
                    <td><span className={`lab-pill ${lg.level === "ERROR" ? "bad" : lg.level === "WARN" ? "warn" : ""}`}>{lg.level}</span></td>
                    <td className="lab-mono">{lg.msg}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="in-right">
          <div className="card in-term-card">
            <h2 className="lab-section-title">{t("incidents.terminal")} <span className="small muted">— {t("incidents.clues", { n: clues })}</span></h2>
            <div className="in-term" ref={termRef} aria-live="polite">
              <div className="muted">{t("incidents.termHint")}</div>
              {history.map((h, i) => (
                <div key={i}>
                  <div className="in-prompt">oncall@prod:~$ {h.cmd} {h.clue && <span className="in-clue">◆ {t("incidents.evidence")}</span>}</div>
                  <pre>{h.out}</pre>
                </div>
              ))}
            </div>
            <form className="row" onSubmit={(e) => (e.preventDefault(), run(cmd))}>
              <input className="lab-input lab-mono grow" list="in-cmds" value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder="help" aria-label={t("incidents.terminal")} disabled={stage === "result"} />
              <datalist id="in-cmds">{["help", ...Object.keys(COMMANDS)].map((c) => <option key={c} value={c} />)}</datalist>
              <button className="btn" type="submit" disabled={stage === "result"}>{t("lab.run")}</button>
            </form>
            <div className="in-quick">
              {Object.keys(COMMANDS).slice(0, 8).map((c) => (
                <button key={c} type="button" className="btn small lab-mono" onClick={() => run(c)} disabled={stage === "result"}>{c.length > 26 ? `${c.slice(0, 24)}…` : c}</button>
              ))}
            </div>
          </div>

          <div className="card">
            {stage === "investigate" && (
              <>
                <p className="small">{t("incidents.investigateHelp")}</p>
                <button type="button" className="btn primary" onClick={() => setStage("diagnose")}>{t("incidents.toDiagnose")}</button>
              </>
            )}
            {stage === "diagnose" && (
              <>
                <h3 className="lab-section-title">{t("incidents.whatCause")}</h3>
                {s.causes.map((c, i) => (
                  <label key={i} className={`co-opt${causeLocked && i === s.cause ? " right" : ""}${causeLocked && cause === i && i !== s.cause ? " wrong" : ""}`}>
                    <input type="radio" name="cause" disabled={causeLocked} checked={cause === i} onChange={() => setCause(i)} /> {tx(c)}
                  </label>
                ))}
                {!causeLocked ? (
                  <div className="row">
                    <button type="button" className="btn" onClick={() => setStage("investigate")}>← {t("incidents.moreEvidence")}</button>
                    <button type="button" className="btn primary" disabled={cause === null} onClick={() => setCauseLocked(true)}>{t("incidents.lockCause")}</button>
                  </div>
                ) : (
                  <>
                    <div className={`lab-feedback ${cause === s.cause ? "ok" : "bad"}`}>{cause === s.cause ? t("incidents.causeRight") : t("incidents.causeWrong")}</div>
                    <button type="button" className="btn primary" onClick={() => setStage("mitigate")}>{t("incidents.toMitigate")}</button>
                  </>
                )}
              </>
            )}
            {stage === "mitigate" && (
              <>
                <h3 className="lab-section-title">{t("incidents.chooseAction")}</h3>
                <p className="small muted">{t("incidents.actionCost")}</p>
                {s.actions.map((a, i) => (
                  <div key={i} className={`in-action ${applied.includes(i) ? a.kind : ""}`}>
                    <button type="button" className="btn small" disabled={applied.includes(i) || fixed} onClick={() => apply(i)}>{t("incidents.apply")}</button>
                    <div>
                      <div>{tx(a.text)}</div>
                      {applied.includes(i) && <div className="small">{a.kind === "fix" ? "✓" : a.kind === "harmful" ? "✖" : "•"} {tx(a.result)}</div>}
                    </div>
                  </div>
                ))}
                <button type="button" className="btn primary mt" disabled={!applied.length} onClick={() => setStage("report")}>{t("incidents.toReport")}</button>
              </>
            )}
            {stage === "report" && (
              <>
                <h3 className="lab-section-title">{t("incidents.postmortem")}</h3>
                <p className="small muted">{t("incidents.reportHelp")}</p>
                <div className="small"><strong>{t("incidents.timeline")}</strong></div>
                <ul className="small lab-mono in-timeline">{timeline.map((x, i) => <li key={i}>{x}</li>)}</ul>
                {FIELDS.map((f) => (
                  <label key={f} className="small in-field">
                    {t(`incidents.field.${f}`)}
                    <textarea className="lab-textarea" rows={2} value={report[f] ?? ""} onChange={(e) => setReport({ ...report, [f]: e.target.value })} />
                  </label>
                ))}
                <button type="button" className="btn primary" onClick={finish}>{t("incidents.finish")}</button>
              </>
            )}
            {stage === "result" && (
              <>
                <div className="co-grade">{total}</div>
                <ul className="small in-break">
                  <li>{cause === s.cause ? "✓" : "✖"} {t("incidents.score.cause")}</li>
                  <li>{fixed ? "✓" : "✖"} {t("incidents.score.fixed")}</li>
                  <li>{harmful ? `✖ ${t("incidents.score.harmful", { n: harmful })}` : `✓ ${t("incidents.score.noHarm")}`}</li>
                  <li>⏱ {t("incidents.score.time", { n: minutes })}</li>
                  <li>◆ {t("incidents.score.evidence", { n: clues })}</li>
                  <li>📝 {t("incidents.score.report", { n: Math.round(reportScore * 100) })}</li>
                </ul>
                <div className="lab-explain">{tx(s.lesson)}</div>
                <div className="row wrap mt">
                  <button type="button" className="btn" onClick={() => download(`postmortem-${s.id}.md`, markdown())}>⬇ {t("incidents.exportReport")}</button>
                  <button type="button" className="btn primary" onClick={() => navigate("/incidents")}>{t("incidents.next")}</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Chart({ m, recovered, label }: { m: Metric; recovered: boolean; label: string }) {
  const data = useMemo(() => {
    const d = series(m);
    if (!recovered) return d;
    return [...d, ...series({ ...m, base: m.peak, peak: m.base, at: 0 }, 12, 7)];
  }, [m, recovered]);
  const W = 260, H = 90;
  const max = Math.max(m.threshold, ...data) * 1.1;
  const x = (i: number) => (i / (data.length - 1)) * W;
  const y = (v: number) => H - (v / max) * H;
  const last = data[data.length - 1];
  const bad = m.peak > m.base ? last > m.threshold : last < m.threshold;
  return (
    <div className="card in-chart">
      <div className="row small">
        <span className="grow">{label}</span>
        <strong className={bad ? "err-text" : "ok-text"}>{last}{m.unit}</strong>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${last}${m.unit}`}>
        <line x1={0} x2={W} y1={y(m.threshold)} y2={y(m.threshold)} className="in-thr" />
        <polyline points={data.map((v, i) => `${x(i)},${y(v)}`).join(" ")} className={`in-line${bad ? " bad" : ""}`} />
      </svg>
    </div>
  );
}

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
