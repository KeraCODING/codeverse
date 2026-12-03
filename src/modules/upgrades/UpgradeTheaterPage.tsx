// Upgrade Theater page: dependencies on a stage — safe patches, features, and breaking majors —
// with registry versions fetched on request and copyable commands. Nothing is installed for you.
import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { isTauri, useWorkspace, errorText } from "../studio/api";
import { walkProject } from "../studio/walk";
import { askMentor } from "../mentor/store";
import { MANIFEST, bumpOf, command, latestFrom, parseManifest, registryUrl, type Bump, type Dep } from "./upgrades";

interface Row extends Dep { latest: string | null; bump: Bump; error?: string }
const STAGES: Bump[] = ["major", "minor", "patch", "same", "unknown"];

export default function UpgradeTheaterPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [deps, setDeps] = useState<Dep[] | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [devToo, setDevToo] = useState(true);

  async function scan() {
    setErr(null);
    setRows(null);
    setBusy(t("studio.search.busy"));
    try {
      const files = await walkProject({ test: MANIFEST, maxFiles: 60 });
      setDeps(files.flatMap((f) => parseManifest(f.path, f.text)));
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  async function check() {
    if (!deps) return;
    if (!navigator.onLine) return setErr(t("up.offline"));
    const { fetch } = await import("@tauri-apps/plugin-http");
    const out: Row[] = [];
    let i = 0;
    const work = deps.slice(0, 400);
    const next = async (): Promise<void> => {
      const d = work[i++];
      if (!d) return;
      setBusy(t("up.checking", { n: i, total: work.length }));
      try {
        const r = await fetch(registryUrl(d), { headers: { Accept: "application/json", "User-Agent": "GhostCoder (https://github.com/knownns/codeverse)" } });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const latest = latestFrom(d, await r.json());
        out.push({ ...d, latest, bump: bumpOf(d.current, latest) });
      } catch (e) {
        out.push({ ...d, latest: null, bump: "unknown", error: errorText(e) });
      }
      return next();
    };
    await Promise.all(Array.from({ length: 6 }, next)); // at most 6 requests at a time
    setRows(out.sort((a, b) => a.name.localeCompare(b.name)));
    setBusy(null);
  }

  const shown = useMemo(() => (rows ?? []).filter((r) => devToo || !r.dev), [rows, devToo]);
  const plan = (stage: Bump[]) => shown.filter((r) => stage.includes(r.bump) && r.latest).map((r) => command(r, r.latest!)).join("\n");

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.upgrades.title")}</h1><p className="muted">{t("module.upgrades.desc")}</p></header>
      {!isTauri() || !ws ? <div className="banner">{t("lab.needProject")}</div> : (
        <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
          <button type="button" className="btn small" disabled={!!busy} onClick={() => void scan()}>{t("up.scan", { name: ws.name })}</button>
          {deps && <button type="button" className="btn primary small" disabled={!!busy || !deps.length} onClick={() => void check()}>{t("up.check", { n: deps.length })}</button>}
          <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={devToo} onChange={(e) => setDevToo(e.target.checked)} />{t("up.dev")}</label>
          {busy && <span className="small muted">{busy}</span>}
        </div>
      )}
      <p className="small muted">{t("up.privacy")}</p>
      {err && <p className="st-warn small">{err}</p>}
      {deps && !rows && (
        <div className="card"><h2>{t("up.found", { n: deps.length })}</h2>
          <ul className="small up-cols">{deps.map((d, i) => <li key={i}><b>{d.name}</b> <span className="muted">{d.spec} · {d.eco}{d.dev ? " · dev" : ""}</span></li>)}</ul>
        </div>
      )}
      {rows && (
        <>
          <div className="tl-stats">{STAGES.map((s) => <div key={s} className={`hero-stat up-${s}`}><b>{shown.filter((r) => r.bump === s).length}</b><span className="small muted">{t(`up.bump.${s}`)}</span></div>)}</div>
          <div className="up-stage">
            {(["patch", "minor", "major"] as Bump[]).map((s) => {
              const list = shown.filter((r) => r.bump === s);
              return (
                <div key={s} className={`card up-col up-${s}`}>
                  <h2>{t(`up.bump.${s}`)} <span className="small muted">({list.length})</span></h2>
                  <p className="small muted">{t(`up.help.${s}`)}</p>
                  <ul>{list.map((r, i) => <li key={i}><b>{r.name}</b> <span className="mono small">{r.current} → {r.latest}</span> <span className="small muted">{r.eco}{r.dev ? " · dev" : ""}</span></li>)}</ul>
                  {list.length > 0 && (
                    <div className="row wrap" style={{ gap: 6 }}>
                      <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(plan([s]))}>{t("up.copyCmds")}</button>
                      {s === "major" && <button type="button" className="btn small" onClick={() => askMentor(t("up.ask"), { title: `Upgrade Theater: ${ws?.name}`, language: "text", code: list.map((r) => `${r.eco} ${r.name}: ${r.current} → ${r.latest}`).join("\n") })}>{t("factory.askMentor")}</button>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {shown.some((r) => r.error) && <details className="card"><summary>{t("up.errors", { n: shown.filter((r) => r.error).length })}</summary><ul className="small">{shown.filter((r) => r.error).map((r, i) => <li key={i}>{r.name}: {r.error}</li>)}</ul></details>}
          <div className="card"><h2>{t("up.plan")}</h2><p className="small muted">{t("up.planHelp")}</p><pre className="mono small up-plan">{plan(["patch", "minor"]) || "—"}</pre></div>
        </>
      )}
      <style>{`.up-stage{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}.up-col ul{list-style:none;padding:0;display:grid;gap:4px;max-height:360px;overflow:auto}
        .up-patch{border-top:3px solid var(--success,#3ecf8e)}.up-minor{border-top:3px solid var(--warning,#e0b45c)}.up-major{border-top:3px solid var(--error,#ef5b6b)}.up-plan{white-space:pre-wrap;background:var(--bg-2);padding:10px;border-radius:6px}.up-cols{columns:3 220px}`}</style>
    </section>
  );
}
