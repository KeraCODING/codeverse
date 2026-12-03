// Data Journey page: type a name, see where it is born, imported, changed, shown, stored and sent.
import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { fs, isTauri, useWorkspace, errorText, type SearchHit } from "../studio/api";
import { askMentor } from "../mentor/store";
import { journey, ORDER, type Stage } from "./journey";

const COLOR: Record<Stage, string> = { define: "#8b5cf6", import: "#6aa8ff", write: "#e0b45c", read: "#7d76a0", render: "#56d4e8", storage: "#3ecf8e", network: "#f0a6c9", test: "#9aa0b4" };

export default function DataJourneyPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [name, setName] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [only, setOnly] = useState<Stage | null>(null);
  const [asked, setAsked] = useState("");
  const j = useMemo(() => (hits ? journey(hits, asked) : null), [hits, asked]);

  const run = async () => {
    const n = name.trim();
    if (n.length < 2) return;
    setBusy(true);
    setErr(null);
    try {
      setHits(await fs.search(n));
      setAsked(n);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.journey.title")}</h1><p className="muted">{t("module.journey.desc")}</p></header>
      {!isTauri() || !ws ? <div className="banner">{t("lab.needProject")}</div> : (
        <form className="row wrap" style={{ gap: 8 }} onSubmit={(e) => (e.preventDefault(), void run())}>
          <input className="mono" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("dj.placeholder")} aria-label={t("dj.placeholder")} style={{ minWidth: 260 }} />
          <button type="submit" className="btn primary small" disabled={busy || name.trim().length < 2}>{busy ? t("studio.search.busy") : t("dj.trace")}</button>
        </form>
      )}
      {err && <p className="st-warn small">{err}</p>}
      {j && (
        <>
          <p className="small muted">{t("dj.summary", { name: asked, n: j.stops.length, files: j.files.length })}</p>
          {j.stops.length === 0 && <div className="banner">{t("studio.pick.none")}</div>}
          <div className="row wrap" style={{ gap: 6 }}>
            {ORDER.map((s) => {
              const n = j.stops.filter((x) => x.stage === s).length;
              return n ? <button key={s} type="button" className="aic-chip" aria-pressed={only === s} onClick={() => setOnly(only === s ? null : s)}><i className="dj-dot" style={{ background: COLOR[s] }} />{t(`dj.stage.${s}`)} · {n}</button> : null;
            })}
          </div>
          <ol className="dj-flow">
            {j.files.filter((f) => !only || f.stages.includes(only)).map((f) => (
              <li key={f.file} className="card">
                <div className="row between wrap"><b className="mono">{f.file}</b><span className="row" style={{ gap: 4 }}>{f.stages.map((s) => <span key={s} className="dj-tag" style={{ borderColor: COLOR[s], color: COLOR[s] }}>{t(`dj.stage.${s}`)}</span>)}</span></div>
                <ul className="dj-lines">
                  {j.stops.filter((s) => s.file === f.file && (!only || s.stage === only)).slice(0, 40).map((s, i) => (
                    <li key={i}><i className="dj-dot" style={{ background: COLOR[s.stage] }} title={t(`dj.stage.${s.stage}`)} /><span className="muted small">{s.line}</span><code>{s.text}</code></li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          {j.stops.length > 0 && <button type="button" className="btn small" onClick={() => askMentor(t("dj.ask", { name: asked }), { title: `Data Journey: ${asked}`, language: "text", code: j.stops.slice(0, 120).map((s) => `${s.file}:${s.line} [${s.stage}] ${s.text}`).join("\n") })}>{t("factory.askMentor")}</button>}
        </>
      )}
      <style>{`.dj-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;flex:none}.dj-flow{list-style:none;padding:0;display:grid;gap:10px;counter-reset:dj}.dj-flow>li{position:relative}.dj-flow>li+li::before{content:"↓";position:absolute;top:-16px;left:18px;color:var(--muted)}
        .dj-tag{font-size:11px;border:1px solid;border-radius:999px;padding:0 6px}.dj-lines{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:3px}.dj-lines li{display:flex;gap:8px;align-items:baseline}.dj-lines code{white-space:pre-wrap;word-break:break-all;font-size:12px}`}</style>
    </section>
  );
}
