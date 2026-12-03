// Ghost Reverse Engineering & Reconstruction Studio: Study → Build → Check → Ready, for software
// the user owns or may examine. Clean Room (default) records only observable evidence; Deep mode
// reads source files of a folder the user explicitly authorizes. No DRM, licence or access-control
// bypass, no credential extraction. The external Craft Anything engine can be used from the
// terminal when installed; GhostCoder does not bundle it.
import { useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { fs, isTauri, openLink, useWorkspace, errorText, type Entry } from "../studio/api";
import { askMentor } from "../mentor/store";
import { study, type FileInfo, type StudyReport } from "./analyze";
import "./craft.css";

const STAGES = ["study", "build", "check", "ready"] as const;
type Stage = (typeof STAGES)[number];
interface Evidence { id: string; kind: "observation" | "screenshot" | "measurement" | "behavior"; text: string; confidence: "high" | "medium" | "low"; at: number }
interface CraftState { mode: "clean" | "deep"; authorized: Record<string, boolean>; evidence: Evidence[]; target: string; goal: string; checks: Record<string, boolean> }
const KEY = "gc.craft";
const SKIP = new Set(["node_modules", ".git", "target", "dist", "build", ".next", "__pycache__", ".venv", "bin", "obj"]);
const CHECKS = ["layout", "navigation", "typography", "colors", "responsive", "behavior", "tests", "build"] as const;

function load(): CraftState {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<CraftState>;
    return { mode: v.mode === "deep" ? "deep" : "clean", authorized: v.authorized ?? {}, evidence: Array.isArray(v.evidence) ? v.evidence : [], target: v.target ?? "", goal: v.goal ?? "", checks: v.checks ?? {} };
  } catch {
    return { mode: "clean", authorized: {}, evidence: [], target: "", goal: "", checks: {} };
  }
}

export default function CraftPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [s, setS] = useState<CraftState>(load);
  const [stage, setStage] = useState<Stage>("study");
  const [report, setReport] = useState<StudyReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ev, setEv] = useState({ kind: "observation" as Evidence["kind"], text: "", confidence: "medium" as Evidence["confidence"] });
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* blocked */ }
  }, [s]);
  const authorized = !!(ws && s.authorized[ws.root]);

  async function deepStudy() {
    if (!ws || !authorized) return;
    setBusy(true);
    setErr(null);
    const files: FileInfo[] = [];
    const queue = [""];
    try {
      while (queue.length && files.length < 3000) {
        const items: Entry[] = await fs.list(queue.shift()!);
        for (const e of items) {
          if (e.isDir) { if (!SKIP.has(e.name)) queue.push(e.path); continue; }
          let text: string | undefined;
          if (e.size < 300 * 1024 && /\.(json|toml|txt|md|ts|tsx|js|jsx|mjs|py|rs|go|java|kt|cs|cpp|cc|c|h|hpp|php|rb|swift|html|css|scss|sql|dart|vue|svelte|yaml|yml|xml|csproj|gradle)$|Dockerfile$|Makefile$/i.test(e.name)) {
            try { text = (await fs.read(e.path)).content; } catch { /* binary */ }
          }
          files.push({ path: e.path, size: e.size, text });
        }
      }
      setReport(study(files));
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const reportText = () =>
    [`# ${t("craft.reportTitle")}: ${s.target || ws?.name || ""}`, `Mode: ${s.mode}`, "",
      ...(report ? [`Files: ${report.files} · Lines: ${report.lines}`, `Languages: ${report.languages.map((l) => `${l.lang} (${l.lines})`).join(", ")}`, `Findings:`, ...report.findings.map((f) => `- ${f.what} [${f.confidence}] — ${f.evidence}`), `Entry points: ${report.entryPoints.join(", ")}`] : []),
      "", "Evidence:", ...s.evidence.map((e) => `- (${e.kind}, ${e.confidence}) ${e.text}`)].join("\n");

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.craft.title")}</h1><p className="muted">{t("module.craft.desc")}</p></header>
      <div className="banner">{t("craft.rules")}</div>
      <div className="row wrap" style={{ gap: 8 }}>
        {(["clean", "deep"] as const).map((m) => <button key={m} type="button" className="aic-chip" aria-pressed={s.mode === m} onClick={() => setS({ ...s, mode: m })}><b>{t(`craft.mode.${m}`)}</b><small>{t(`craft.mode.${m}.desc`)}</small></button>)}
      </div>
      <label className="field"><span>{t("craft.target")}</span><input value={s.target} onChange={(e) => setS({ ...s, target: e.target.value })} placeholder={t("craft.targetPh")} /></label>
      <ol className="fx-stages">{STAGES.map((x, i) => <li key={x} data-done={STAGES.indexOf(stage) >= i}><button type="button" className="linklike" onClick={() => setStage(x)}><span>{i + 1}</span>{t(`craft.stage.${x}`)}</button></li>)}</ol>

      {stage === "study" && (
        <div className="craft-grid">
          <div className="card">
            <h2>{t("craft.evidence")}</h2>
            <p className="small muted">{t("craft.evidenceHelp")}</p>
            <form className="row wrap" style={{ gap: 6 }} onSubmit={(e) => { e.preventDefault(); if (!ev.text.trim()) return; setS({ ...s, evidence: [...s.evidence, { ...ev, id: `${Date.now()}`, at: Date.now() }] }); setEv({ ...ev, text: "" }); }}>
              <select value={ev.kind} onChange={(e) => setEv({ ...ev, kind: e.target.value as Evidence["kind"] })}>{(["observation", "screenshot", "measurement", "behavior"] as const).map((k) => <option key={k} value={k}>{t(`craft.kind.${k}`)}</option>)}</select>
              <input style={{ flex: 1, minWidth: 200 }} value={ev.text} onChange={(e) => setEv({ ...ev, text: e.target.value })} placeholder={t("craft.evidencePh")} />
              <select value={ev.confidence} onChange={(e) => setEv({ ...ev, confidence: e.target.value as Evidence["confidence"] })}>{(["high", "medium", "low"] as const).map((k) => <option key={k} value={k}>{t(`craft.conf.${k}`)}</option>)}</select>
              <button type="submit" className="btn small">{t("lab.addRule")}</button>
            </form>
            <ul className="craft-ev">{s.evidence.map((e) => <li key={e.id}><span className="tl-type">{t(`craft.kind.${e.kind}`)} · {t(`craft.conf.${e.confidence}`)}</span>{e.text}<button type="button" className="icon-btn" aria-label={t("studio.delete")} onClick={() => setS({ ...s, evidence: s.evidence.filter((x) => x.id !== e.id) })}>×</button></li>)}</ul>
          </div>
          {s.mode === "deep" && (
            <div className="card">
              <h2>{t("craft.deepTitle")}</h2>
              {!isTauri() || !ws ? <p className="small muted">{t("lab.needProject")}</p> : (
                <>
                  <label className="row small" style={{ gap: 8, alignItems: "flex-start" }}>
                    <input type="checkbox" checked={authorized} onChange={(e) => setS({ ...s, authorized: { ...s.authorized, [ws.root]: e.target.checked } })} />
                    <span>{t("craft.authorize", { folder: ws.root })}</span>
                  </label>
                  <button type="button" className="btn primary small" disabled={!authorized || busy} onClick={() => void deepStudy()}>{busy ? t("studio.search.busy") : t("craft.runStudy")}</button>
                </>
              )}
              {err && <p className="small st-warn">{err}</p>}
              {report && (
                <div className="craft-report">
                  <p><b>{report.files}</b> {t("craft.files")} · <b>{report.lines.toLocaleString()}</b> {t("craft.lines")} · {(report.bytes / 1048576).toFixed(1)} MB</p>
                  <ul>{report.languages.slice(0, 8).map((l) => <li key={l.lang}>{l.lang}: {l.files} / {l.lines.toLocaleString()}</li>)}</ul>
                  <h3>{t("craft.findings")}</h3>
                  <ul>{report.findings.map((f, i) => <li key={i}><b>{f.what}</b> <span className="small muted">[{t(`craft.conf.${f.confidence}`)}] {f.evidence}</span></li>)}</ul>
                  <h3>{t("craft.entry")}</h3>
                  <p className="small mono">{report.entryPoints.join(", ") || "—"}</p>
                  <details><summary>{t("craft.deps")}</summary>{report.dependencies.map((d) => <p key={d.source} className="small"><b>{d.source}</b>: {d.names.join(", ")}</p>)}</details>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {stage === "build" && (
        <div className="card">
          <h2>{t("craft.buildTitle")}</h2>
          <p className="small muted">{t("craft.buildHelp")}</p>
          <textarea className="fx-idea" rows={4} value={s.goal} onChange={(e) => setS({ ...s, goal: e.target.value })} placeholder={t("craft.goalPh")} />
          <div className="row wrap" style={{ gap: 6 }}>
            <button type="button" className="btn primary small" disabled={!s.goal.trim()} onClick={() => askMentor(t("craft.planPrompt"), { title: s.target, language: "markdown", code: `${s.goal}\n\n${reportText()}` })}>{t("factory.planWithAi")}</button>
            <a className="btn small" href="#/factory">{t("module.factory.title")}</a>
          </div>
        </div>
      )}

      {stage === "check" && (
        <div className="card">
          <h2>{t("craft.checkTitle")}</h2>
          <p className="small muted">{t("craft.checkHelp")}</p>
          <ul className="lab-laws">{CHECKS.map((c) => <li key={c}><label className="row" style={{ gap: 8 }}><input type="checkbox" checked={!!s.checks[c]} onChange={(e) => setS({ ...s, checks: { ...s.checks, [c]: e.target.checked } })} />{t(`craft.check.${c}`)}</label></li>)}</ul>
          <p className="small muted">{t("craft.engineNote")}</p>
          <button type="button" className="btn small" onClick={() => void openLink("https://github.com/storytold/craft-anything")}>Craft Anything ↗</button>
        </div>
      )}

      {stage === "ready" && (
        <div className="card">
          <h2>{t("craft.readyTitle")}</h2>
          <p>{t("craft.readyCount", { done: CHECKS.filter((c) => s.checks[c]).length, total: CHECKS.length, ev: s.evidence.length })}</p>
          <ul>{CHECKS.filter((c) => !s.checks[c]).map((c) => <li key={c} className="small">{t(`craft.check.${c}`)}</li>)}</ul>
          <div className="row wrap" style={{ gap: 6 }}>
            <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(reportText())}>{t("craft.copyReport")}</button>
            <a className="btn small primary" href="#/studio">{t("factory.openStudio")}</a>
          </div>
        </div>
      )}
    </section>
  );
}
