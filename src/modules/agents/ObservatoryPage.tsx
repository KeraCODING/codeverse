// Agent Observatory: what the agents did, live. Runs, step timelines, models, roles, speed and
// failures — all from real runs on this computer, nothing estimated.
import { useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { loadEvents } from "../../core/events/bus";
import { cancelRun, clearRuns, deleteRun, isActive, stats, useRuns } from "./engine";
import "./agents.css";

export default function ObservatoryPage() {
  const { t } = useI18n();
  const runs = useRuns();
  const s = stats(runs);
  const [, tick] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const live = runs.filter((r) => isActive(r.id));
  useEffect(() => {
    if (!live.length) return;
    const id = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, [live.length]);
  const mentorCalls = loadEvents().filter((e) => e.type === "ai.done" || e.type === "ai.error").length;
  const rate = s.done + s.failed ? Math.round((s.done / (s.done + s.failed)) * 100) : 0;

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.observatory.title")}</h1><p className="muted">{t("module.observatory.desc")}</p></header>
      <div className="tl-stats">
        {[["obs.runs", s.runs], ["obs.live", live.length], ["obs.success", `${rate}%`], ["obs.avg", s.avgMs ? `${(s.avgMs / 1000).toFixed(1)} s` : "—"], ["obs.calls", s.calls], ["obs.chars", s.chars.toLocaleString()], ["obs.mentor", mentorCalls]].map(([k, v]) => (
          <div key={k} className="hero-stat"><b>{v}</b><span className="small muted">{t(String(k))}</span></div>
        ))}
      </div>

      <div className="obs-grid">
        <div className="card">
          <h2>{t("obs.liveTitle")}</h2>
          {live.length === 0 && <p className="muted small">{t("obs.idle")}</p>}
          {live.map((r) => {
            const cur = r.steps.find((x) => x.status === "running");
            return (
              <div key={r.id} className="obs-live">
                <span className="ag-dot ag-running" aria-hidden="true" />
                <div className="grow"><b>{r.goal.slice(0, 80)}</b><p className="small muted">{cur ? `${t(`ag.role.${cur.role}`)}: ${cur.title} · ${cur.output.length} ${t("obs.charsShort")}` : t("ag.planning")} · {Math.round((Date.now() - r.createdAt) / 1000)} s</p></div>
                <button type="button" className="btn small" onClick={() => cancelRun(r.id)}>{t("common.cancel")}</button>
              </div>
            );
          })}
        </div>
        <div className="card">
          <h2>{t("obs.models")}</h2>
          <Bars rows={s.byModel} />
          <h2>{t("obs.roles")}</h2>
          <Bars rows={s.byRole.map(([r, n]) => [t(`ag.role.${r}`), n])} />
        </div>
      </div>

      <div className="card">
        <div className="row between wrap"><h2>{t("obs.timeline")}</h2>{runs.length > 0 && <button type="button" className="btn small" onClick={() => setConfirm(true)}>{t("tl.clear")}</button>}</div>
        {runs.length === 0 && <p className="muted small">{t("ag.none")} <a href="#/agents">{t("module.agents.title")} →</a></p>}
        <ul className="obs-runs">
          {runs.map((r) => {
            const end = r.endedAt ?? Date.now();
            const span = Math.max(1, end - r.createdAt);
            return (
              <li key={r.id}>
                <div className="row between wrap"><span><span className={`ag-dot ag-${r.status}`} aria-hidden="true" /> <b>{r.goal.slice(0, 90)}</b></span>
                  <span className="small muted">{t(`ag.status.${r.status}`)} · {((end - r.createdAt) / 1000).toFixed(1)} s · {r.calls} {t("obs.callsShort")} · {r.model}
                    {!isActive(r.id) && <button type="button" className="icon-btn" aria-label={t("studio.delete")} onClick={() => deleteRun(r.id)}>×</button>}</span></div>
                <div className="obs-gantt" role="img" aria-label={t("obs.timeline")}>
                  {r.steps.map((st, i) => st.startedAt ? (
                    <span key={i} data-status={st.status} title={`${st.title} (${t(`ag.role.${st.role}`)})`}
                      style={{ left: `${((st.startedAt - r.createdAt) / span) * 100}%`, width: `${Math.max(1, (((st.endedAt ?? end) - st.startedAt) / span) * 100)}%` }} />
                  ) : null)}
                </div>
                {r.error && <p className="small st-warn">{r.error}</p>}
              </li>
            );
          })}
        </ul>
      </div>
      <ConfirmDialog open={confirm} title={t("obs.clearTitle")} body={t("tl.clearBody")} confirmLabel={t("tl.clear")} cancelLabel={t("common.cancel")} danger onConfirm={() => (clearRuns(), setConfirm(false))} onClose={() => setConfirm(false)} />
    </section>
  );
}

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return <p className="muted small">—</p>;
  return (
    <ul className="obs-bars">
      {rows.slice(0, 8).map(([k, n]) => <li key={k}><span className="small">{k}</span><span className="obs-bar"><i style={{ width: `${(n / max) * 100}%` }} /></span><b className="small">{n}</b></li>)}
    </ul>
  );
}
