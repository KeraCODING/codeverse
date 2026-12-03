// Contract Radar page: scans the open project and shows the HTTP contract between server and client.
import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useWorkspace, isTauri, errorText } from "../studio/api";
import { walkProject } from "../studio/walk";
import { askMentor } from "../mentor/store";
import { analyze, type Report } from "./radar";
import "../ghostlab/ghostlab.css";

const CODE = /\.(js|jsx|ts|tsx|mjs|cjs|py|go|rs|java|kt|cs|php|rb|vue|svelte)$/i;

export default function ContractRadarPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [r, setR] = useState<Report | null>(null);
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    setErr(null);
    setBusy(1);
    try {
      setR(analyze(await walkProject({ test: CODE, maxFiles: 3000, onProgress: (n) => setBusy(n) })));
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(0);
    }
  };
  const loc = (x: { file: string; line: number }) => <a className="mono small" href="#/studio" title={t("factory.openStudio")}>{x.file}:{x.line}</a>;
  const report = () => r ? [
    `# Contract Radar: ${ws?.name}`,
    `Routes: ${r.endpoints.length}, calls: ${r.calls.length}`,
    "## Calls without a route", ...r.broken.map((c) => `- ${c.method} ${c.path} (${c.file}:${c.line})`),
    "## Wrong method", ...r.wrongMethod.map((w) => `- ${w.call.method} ${w.call.path} → allowed ${w.allowed.join("/")} (${w.call.file}:${w.call.line})`),
    "## Routes never called", ...r.unused.map((e) => `- ${e.method} ${e.path} (${e.file}:${e.line})`),
  ].join("\n") : "";

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.contracts.title")}</h1><p className="muted">{t("module.contracts.desc")}</p></header>
      {!isTauri() || !ws ? <div className="banner">{t("lab.needProject")}</div> : (
        <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
          <button type="button" className="btn primary small" disabled={!!busy} onClick={() => void run()}>{busy ? t("cr.scanning", { n: busy }) : t("cr.scan", { name: ws.name })}</button>
          {r && <button type="button" className="btn small" onClick={() => askMentor(t("cr.ask"), { title: `Contract Radar: ${ws.name}`, language: "markdown", code: report() })}>{t("factory.askMentor")}</button>}
          {r && <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(report())}>{t("craft.copyReport")}</button>}
        </div>
      )}
      {err && <p className="st-warn small">{err}</p>}
      {r && (
        <>
          <div className="tl-stats">
            {([["cr.routes", r.endpoints.length], ["cr.calls", r.calls.length], ["cr.broken", r.broken.length], ["cr.wrong", r.wrongMethod.length], ["cr.unused", r.unused.length], ["cr.dupes", r.duplicates.length]] as const).map(([k, v]) => <div key={k} className="hero-stat"><b>{v}</b><span className="small muted">{t(k)}</span></div>)}
          </div>
          {r.endpoints.length === 0 && <div className="banner">{t("cr.noRoutes")}</div>}
          {r.broken.length > 0 && <div className="card"><h2 className="st-warn">✗ {t("cr.broken")}</h2><p className="small muted">{t("cr.brokenHelp")}</p><ul className="lab-viol">{r.broken.map((c, i) => <li key={i}><b>{c.method}</b> <code>{c.path}</code> {loc(c)} <span className="muted small">{c.via}</span></li>)}</ul></div>}
          {r.wrongMethod.length > 0 && <div className="card"><h2 className="st-warn">⚠ {t("cr.wrong")}</h2><ul className="lab-viol">{r.wrongMethod.map((w, i) => <li key={i}><b>{w.call.method}</b> <code>{w.call.path}</code> → {t("cr.allowed")}: <b>{w.allowed.join(", ")}</b> {loc(w.call)}</li>)}</ul></div>}
          {r.duplicates.length > 0 && <div className="card"><h2>⚠ {t("cr.dupes")}</h2><ul className="lab-viol">{r.duplicates.map((d, i) => <li key={i}><b>{d[0].method}</b> <code>{d[0].path}</code> — {d.map((e, j) => <span key={j}>{loc(e)} </span>)}</li>)}</ul></div>}
          <div className="card">
            <h2>{t("cr.map")}</h2>
            <table className="lab-table">
              <thead><tr><th>{t("cr.method")}</th><th>{t("cr.path")}</th><th>{t("cr.framework")}</th><th>{t("cr.where")}</th><th>{t("cr.used")}</th></tr></thead>
              <tbody>{r.endpoints.map((e, i) => <tr key={i}><td><b>{e.method}</b></td><td><code>{e.path}</code></td><td className="small">{e.framework}</td><td>{loc(e)}</td><td>{r.unused.includes(e) ? <span className="muted">—</span> : "✓"}</td></tr>)}</tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
