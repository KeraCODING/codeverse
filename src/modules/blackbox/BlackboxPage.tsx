// Ghost Blackbox page: filter, search, inspect and export the local flight recorder.
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { clearBox, isRecording, loadBox, setRecording, type BoxKind } from "../../core/blackbox";
import "../timeline/timeline.css";

const KINDS: BoxKind[] = ["session", "event", "nav", "error", "rejection", "console"];

export default function BlackboxPage() {
  const { t } = useI18n();
  const [entries, setEntries] = useState(loadBox);
  const [on, setOn] = useState(isRecording);
  const [kinds, setKinds] = useState<Set<BoxKind>>(new Set(KINDS));
  const [q, setQ] = useState("");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setEntries(loadBox()), 3000);
    return () => window.clearInterval(id);
  }, []);
  const list = useMemo(() => entries.filter((e) => kinds.has(e.kind) && (!q || `${e.text} ${e.detail ?? ""}`.toLowerCase().includes(q.toLowerCase()))).reverse(), [entries, kinds, q]);
  const errors = entries.filter((e) => e.kind === "error" || e.kind === "rejection" || e.kind === "console").length;
  const sessions = entries.filter((e) => e.kind === "session").length;

  const exportJson = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" }));
    a.download = `ghostcoder-blackbox-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.blackbox.title")}</h1><p className="muted">{t("module.blackbox.desc")}</p></header>
      <div className="tl-stats">
        <div className="hero-stat"><b>{entries.length}</b><span className="small muted">{t("bb.entries")}</span></div>
        <div className="hero-stat"><b>{errors}</b><span className="small muted">{t("bb.errors")}</span></div>
        <div className="hero-stat"><b>{sessions}</b><span className="small muted">{t("bb.sessions")}</span></div>
      </div>
      <div className="row wrap" style={{ gap: 8 }}>
        <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={on} onChange={(e) => (setRecording(e.target.checked), setOn(e.target.checked))} />{t("bb.recording")}</label>
        {KINDS.map((k) => <button key={k} type="button" className="aic-chip" aria-pressed={kinds.has(k)} onClick={() => setKinds((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })}>{t(`bb.kind.${k}`)}</button>)}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("tl.search")} aria-label={t("tl.search")} />
        <button type="button" className="btn small" disabled={!entries.length} onClick={exportJson}>{t("themes.export")}</button>
        <button type="button" className="btn small" disabled={!entries.length} onClick={() => setConfirm(true)}>{t("tl.clear")}</button>
      </div>
      <p className="small muted">{t("bb.privacy")}</p>
      <ul className="tl-list">
        {list.length === 0 && <li className="muted small">{t("bb.empty")}</li>}
        {list.slice(0, 500).map((e, i) => (
          <li key={`${e.at}-${i}`} className="tl-item" data-kind={e.kind}>
            <span className="tl-type">{t(`bb.kind.${e.kind}`)}</span>
            <span className="small muted">{new Date(e.at).toLocaleString()}</span>
            <b className={e.kind === "error" || e.kind === "rejection" ? "st-warn" : undefined}>{e.text}</b>
            {e.detail && <details><summary className="small">{t("bb.details")}</summary><pre className="mono small bb-pre">{e.detail}</pre></details>}
          </li>
        ))}
      </ul>
      <ConfirmDialog open={confirm} title={t("bb.clearTitle")} body={t("tl.clearBody")} confirmLabel={t("tl.clear")} cancelLabel={t("common.cancel")} danger onConfirm={() => (clearBox(), setEntries([]), setConfirm(false))} onClose={() => setConfirm(false)} />
    </section>
  );
}
