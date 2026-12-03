// Living Dashboard: widgets the user adds, removes, reorders and resizes. Every number comes
// from real local data (system monitor, event timeline, projects, Ollama); nothing is invented.
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { loadEvents, onEvent, type GhostEvent } from "../../core/events/bus";
import { getFavorites } from "../../core/activity/activity";
import { invoke, isTauri, openWorkspace, recentWorkspaces } from "../studio/api";
import { ollamaVersion } from "../aicenter/api";
import "./dashboard-widgets.css";

export const WIDGETS = ["system", "projects", "activity", "build", "ai", "focus", "favorites", "week"] as const;
type W = (typeof WIDGETS)[number];
interface Slot { id: W; wide: boolean }
const KEY = "gc.dashboard.widgets";
const PRESETS = "gc.dashboard.presets";
export const DEFAULT_LAYOUT: Slot[] = [{ id: "projects", wide: false }, { id: "build", wide: false }, { id: "system", wide: false }, { id: "activity", wide: true }, { id: "focus", wide: false }];

export function sanitizeLayout(v: unknown): Slot[] {
  if (!Array.isArray(v)) return DEFAULT_LAYOUT;
  const seen = new Set<string>();
  return v.filter((s): s is Slot => !!s && WIDGETS.includes((s as Slot).id) && !seen.has((s as Slot).id) && !!seen.add((s as Slot).id)).map((s) => ({ id: s.id, wide: !!s.wide }));
}
const load = (): Slot[] => { try { const raw = localStorage.getItem(KEY); return raw ? sanitizeLayout(JSON.parse(raw)) : DEFAULT_LAYOUT; } catch { return DEFAULT_LAYOUT; } };

export function Widgets() {
  const { t } = useI18n();
  const [slots, setSlots] = useState<Slot[]>(load);
  const [editing, setEditing] = useState(false);
  const save = (s: Slot[]) => { setSlots(s); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* blocked */ } };
  const move = (i: number, d: number) => { const s = [...slots]; const [x] = s.splice(i, 1); s.splice(Math.max(0, Math.min(s.length, i + d)), 0, x); save(s); };
  const presets = (() => { try { return JSON.parse(localStorage.getItem(PRESETS) ?? "{}") as Record<string, Slot[]>; } catch { return {}; } })();
  return (
    <section className="wd" aria-labelledby="wd-t">
      <div className="row between wrap">
        <h2 id="wd-t">{t("wd.title")}</h2>
        <span className="row wrap" style={{ gap: 6 }}>
          {editing && Object.keys(presets).map((n) => <button key={n} type="button" className="btn small" onClick={() => save(sanitizeLayout(presets[n]))}>{n}</button>)}
          {editing && <button type="button" className="btn small" onClick={() => { const n = window.prompt(t("wd.presetName")); if (n) { try { localStorage.setItem(PRESETS, JSON.stringify({ ...presets, [n.slice(0, 30)]: slots })); } catch { /* blocked */ } } }}>{t("wd.savePreset")}</button>}
          {editing && <button type="button" className="btn small" onClick={() => save(DEFAULT_LAYOUT)}>{t("wd.reset")}</button>}
          <button type="button" className="btn small" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>{editing ? t("wd.done") : t("wd.customize")}</button>
        </span>
      </div>
      {editing && (
        <div className="wd-add row wrap">
          {WIDGETS.filter((w) => !slots.some((s) => s.id === w)).map((w) => <button key={w} type="button" className="aic-chip" onClick={() => save([...slots, { id: w, wide: false }])}>+ {t(`wd.${w}`)}</button>)}
        </div>
      )}
      <div className="wd-grid">
        {slots.map((s, i) => (
          <div key={s.id} className="card wd-card" data-wide={s.wide}>
            <div className="wd-head">
              <h3>{t(`wd.${s.id}`)}</h3>
              {editing && (
                <span className="wd-tools">
                  <button type="button" aria-label="←" onClick={() => move(i, -1)}>←</button>
                  <button type="button" aria-label="→" onClick={() => move(i, 1)}>→</button>
                  <button type="button" aria-label={t("wd.resize")} onClick={() => save(slots.map((x) => (x.id === s.id ? { ...x, wide: !x.wide } : x)))}>{s.wide ? "▭" : "▬"}</button>
                  <button type="button" aria-label={t("studio.delete")} onClick={() => save(slots.filter((x) => x.id !== s.id))}>×</button>
                </span>
              )}
            </div>
            <Body id={s.id} />
          </div>
        ))}
      </div>
    </section>
  );
}

function useEvents() {
  const [ev, setEv] = useState<GhostEvent[]>(loadEvents);
  useEffect(() => onEvent((e) => setEv((x) => [...x.slice(-1999), e])), []);
  return ev;
}

function Body({ id }: { id: W }) {
  const { t, formatDateTime } = useI18n();
  const ev = useEvents();
  const [sys, setSys] = useState<{ cpuUsagePercent: number; memoryUsedBytes: number; memoryTotalBytes: number } | null>(null);
  const [ollama, setOllama] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (id === "system" && isTauri()) {
      const tick = () => !document.hidden && void invoke<typeof sys>("ai_system").then(setSys, () => {});
      tick();
      const h = window.setInterval(tick, 3000);
      return () => window.clearInterval(h);
    }
    if (id === "ai") void ollamaVersion().then(setOllama);
  }, [id]);
  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); return d; });
    return days.map((d) => ({ d, n: ev.filter((e) => e.at >= d.getTime() && e.at < d.getTime() + 86400000).length }));
  }, [ev]);
  switch (id) {
    case "system":
      if (!isTauri()) return <p className="small muted">{t("aicenter.desktopOnlyShort")}</p>;
      return sys ? (<>
        <Bar label="CPU" v={sys.cpuUsagePercent} />
        <Bar label="RAM" v={(sys.memoryUsedBytes / sys.memoryTotalBytes) * 100} />
      </>) : <p className="small muted">{t("common.loading")}</p>;
    case "projects": {
      const r = recentWorkspaces().slice(0, 5);
      return r.length ? <ul className="wd-list">{r.map((w) => <li key={w.root}><button type="button" className="linklike" onClick={() => void openWorkspace(w.root).then(() => (location.hash = "#/studio"), () => {})}>{w.name}</button></li>)}</ul> : <p className="small muted">{t("wd.noProjects")}</p>;
    }
    case "activity": {
      const last = [...ev].reverse().slice(0, 6);
      return last.length ? <ul className="wd-list">{last.map((e) => <li key={e.id}><span className="tl-type">{t(`tl.type.${e.type}`)}</span> {e.title} <span className="small muted">{formatDateTime(e.at)}</span></li>)}</ul> : <p className="small muted">{t("tl.empty")}</p>;
    }
    case "build": {
      const b = [...ev].reverse().find((e) => e.type.startsWith("build.") || e.type.startsWith("test."));
      return b ? <p><span className={`wd-state ${b.type.split(".")[1]}`}>{t(`tl.type.${b.type}`)}</span><br /><b>{b.title}</b><br /><span className="small muted">{b.project} · {formatDateTime(b.at)}</span></p> : <p className="small muted">{t("wd.noBuilds")}</p>;
    }
    case "ai":
      return <p>{ollama === undefined ? t("common.loading") : ollama ? `Ollama ${ollama} ✓` : t("hud.noLocalAi")}<br /><a className="small" href="#/aicenter">{t("module.aicenter.title")}</a></p>;
    case "favorites": {
      const f = getFavorites().slice(0, 6);
      return f.length ? <ul className="wd-list">{f.map((x) => <li key={x.href}><a href={x.href}>{x.title}</a></li>)}</ul> : <p className="small muted">{t("wd.noFavorites")}</p>;
    }
    case "week": {
      const max = Math.max(1, ...week.map((w) => w.n));
      return <div className="wd-week">{week.map((w) => <div key={w.d.toISOString()} title={`${w.d.toLocaleDateString()}: ${w.n}`}><i style={{ height: `${(w.n / max) * 100}%` }} /><span>{w.d.toLocaleDateString(undefined, { weekday: "narrow" })}</span></div>)}</div>;
    }
    case "focus":
      return <Focus />;
  }
}

function Bar({ label, v }: { label: string; v: number }) {
  return <div className="aic-meter"><div className="row between small"><span>{label}</span><span className="mono">{Math.round(v)}%</span></div><div className="aic-bar"><span style={{ transform: `scaleX(${Math.min(100, v) / 100})` }} /></div></div>;
}

/** Ghost Focus: a Pomodoro timer (25/5) that counts real time and notifies at the end. */
function Focus() {
  const { t } = useI18n();
  const [end, setEnd] = useState<number | null>(null);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const h = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= end) {
        setEnd(null);
        try { new Notification("GhostCoder", { body: mode === "focus" ? t("wd.focusDone") : t("wd.breakDone") }); } catch { /* not allowed */ }
        setMode(mode === "focus" ? "break" : "focus");
      }
    }, 500);
    return () => window.clearInterval(h);
  }, [end, mode, t]);
  const left = end ? Math.max(0, end - now) : (mode === "focus" ? 25 : 5) * 60000;
  const mm = String(Math.floor(left / 60000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  return (
    <div className="wd-focus">
      <b className="mono">{mm}:{ss}</b>
      <span className="small muted">{t(`wd.${mode}`)}</span>
      <button type="button" className="btn small" onClick={() => setEnd(end ? null : Date.now() + left)}>{end ? t("wd.stop") : t("wd.start")}</button>
    </div>
  );
}
