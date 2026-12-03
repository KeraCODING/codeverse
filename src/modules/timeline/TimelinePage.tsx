// Ghost Visual Timeline: real, locally recorded events (builds, tests, commits, saves, AI).
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { EmptyState } from "../../ui/brand/GhostMark";
import { clearEvents, loadEvents, onEvent, type GhostEvent } from "../../core/events/bus";
import "./timeline.css";

const GROUPS = ["all", "project", "file", "build", "test", "git", "ai", "terminal"] as const;

export default function TimelinePage() {
  const { t, formatDateTime } = useI18n();
  const [events, setEvents] = useState<GhostEvent[]>(loadEvents);
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("all");
  const [project, setProject] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => onEvent((e) => setEvents((x) => [...x, e].slice(-2000))), []);
  const projects = useMemo(() => [...new Set(events.map((e) => e.project).filter(Boolean))] as string[], [events]);
  const list = useMemo(() => {
    const ql = q.toLowerCase();
    return [...events].reverse().filter((e) => (group === "all" || e.type.startsWith(group)) && (!project || e.project === project) && (!ql || `${e.title} ${e.detail ?? ""}`.toLowerCase().includes(ql))).slice(0, 500);
  }, [events, group, project, q]);
  const days = useMemo(() => {
    const m = new Map<string, GhostEvent[]>();
    for (const e of list) {
      const d = new Date(e.at).toDateString();
      m.set(d, [...(m.get(d) ?? []), e]);
    }
    return [...m.entries()];
  }, [list]);
  const stats = useMemo(() => {
    const since = Date.now() - 7 * 86400000;
    const w = events.filter((e) => e.at >= since);
    return { builds: w.filter((e) => e.type === "build.ok").length, fails: w.filter((e) => e.type === "build.fail").length, commits: w.filter((e) => e.type === "git.commit").length, saves: w.filter((e) => e.type === "file.save").length };
  }, [events]);
  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.timeline.title")}</h1><p className="muted">{t("module.timeline.desc")}</p></header>
      <div className="tl-stats">
        {(["builds", "fails", "commits", "saves"] as const).map((k) => <div key={k} className="hero-stat"><b>{stats[k]}</b><span className="small muted">{t(`tl.stat.${k}`)}</span></div>)}
      </div>
      <div className="row wrap tl-filters">
        {GROUPS.map((g) => <button key={g} type="button" className="aic-chip" aria-pressed={group === g} onClick={() => setGroup(g)}>{t(`tl.group.${g}`)}</button>)}
        <select value={project} onChange={(e) => setProject(e.target.value)} aria-label={t("tl.project")}><option value="">{t("tl.allProjects")}</option>{projects.map((p) => <option key={p} value={p}>{p}</option>)}</select>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("tl.search")} aria-label={t("tl.search")} />
        {events.length > 0 && <button type="button" className="btn small" onClick={() => setConfirm(true)}>{t("tl.clear")}</button>}
      </div>
      {list.length === 0 && <EmptyState>{t("tl.empty")}</EmptyState>}
      {days.map(([day, es]) => (
        <div key={day} className="tl-day">
          <h2 className="tl-date">{new Date(es[0].at).toLocaleDateString()}</h2>
          <ol className="tl-list">
            {es.map((e) => (
              <li key={e.id} className="tl-item" data-kind={e.type.split(".")[1]} data-group={e.type.split(".")[0]}>
                <span className="tl-dot" aria-hidden="true" />
                <button type="button" className="tl-card" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                  <span className="tl-type">{t(`tl.type.${e.type}`)}</span>
                  <b>{e.title}</b>
                  <span className="small muted">{formatDateTime(e.at)}{e.project ? ` · ${e.project}` : ""}</span>
                </button>
                {open === e.id && e.detail && <pre className="tl-detail mono">{e.detail}</pre>}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <ConfirmDialog open={confirm} title={t("tl.clearTitle")} body={t("tl.clearBody")} confirmLabel={t("tl.clear")} cancelLabel={t("common.cancel")} danger onConfirm={() => (clearEvents(), setEvents([]), setConfirm(false))} onClose={() => setConfirm(false)} />
    </section>
  );
}
