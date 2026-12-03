// Ghost Project Factory: Idea → template → open in Code Studio → build / test / package with
// live logs → artifacts. Every step is a real command the user starts; nothing runs on its own.
import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { NewProject } from "../studio/NewProject";
import { BuildPanel } from "../studio/BuildPanel";
import { isTauri, openWorkspace, pickFolder, recentWorkspaces, useWorkspace, errorText } from "../studio/api";
import { askMentor } from "../mentor/store";
import { cachedTools, detectTools, launchTool } from "../devtools/api";
import "../studio/studio.css";

const STAGES = ["idea", "plan", "structure", "code", "test", "build", "package", "publish"] as const;

export default function FactoryPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [log, setLog] = useState<string[]>([]);
  const [problems, setProblems] = useState<{ file: string; line: number; message: string }[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [idea, setIdea] = useState("");
  const openIn = async (id: string) => {
    try {
      const tools = cachedTools() ?? (await detectTools());
      const tool = tools.find((x) => (id === "vs" ? x.id.startsWith("vs:") : x.id === id) && x.installed);
      if (!tool) return setErr(t("factory.toolMissing"));
      await launchTool(tool.id, ws?.root ?? null);
    } catch (e) {
      setErr(errorText(e));
    }
  };
  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.factory.title")}</h1><p className="muted">{t("module.factory.desc")}</p></header>
      {!isTauri() && <div className="banner">{t("studio.desktopOnly")}</div>}
      <ol className="fx-stages" aria-label={t("factory.pipeline")}>
        {STAGES.map((s, i) => <li key={s} data-done={!!ws && i < 3}><span>{i + 1}</span>{t(`factory.stage.${s}`)}</li>)}
      </ol>
      <div className="card">
        <h2>{t("factory.ideaTitle")}</h2>
        <p className="small muted">{t("factory.ideaHelp")}</p>
        <textarea className="fx-idea" rows={3} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={t("factory.ideaPlaceholder")} />
        <button type="button" className="btn primary small" disabled={!idea.trim()} onClick={() => askMentor(t("factory.planPrompt"), { title: t("factory.ideaTitle"), language: "text", code: idea })}>{t("factory.planWithAi")}</button>
      </div>
      <div className="st-welcome-grid">
        <NewProject />
        <div className="card">
          <h2>{t("factory.current")}</h2>
          {ws ? (
            <>
              <p><b>{ws.name}</b><br /><span className="small muted">{ws.root}</span></p>
              <div className="row wrap" style={{ gap: 6 }}>
                <a className="btn small primary" href="#/studio">{t("factory.openStudio")}</a>
                <button type="button" className="btn small" onClick={() => void openIn("vscode")}>VS Code</button>
                <button type="button" className="btn small" onClick={() => void openIn("vs")}>Visual Studio</button>
              </div>
            </>
          ) : (
            <>
              <button type="button" className="btn" disabled={!isTauri()} onClick={() => void pickFolder(t("studio.openFolder")).then((d) => { if (d) void openWorkspace(d).catch((e) => setErr(errorText(e))); })}>{t("studio.openFolder")}</button>
              <ul className="st-recent" style={{ marginTop: 10 }}>
                {recentWorkspaces().slice(0, 5).map((w) => <li key={w.root}><button type="button" onClick={() => void openWorkspace(w.root).catch((e) => setErr(errorText(e)))}><b>{w.name}</b><span className="muted small">{w.root}</span></button></li>)}
              </ul>
            </>
          )}
          {err && <p className="small st-warn">{err}</p>}
        </div>
      </div>
      {ws && (
        <div className="fx-build">
          <div className="card"><h2>{t("factory.buildTitle")}</h2><BuildPanel onStart={() => (setLog([]), setProblems([]))} onLine={(l) => setLog((x) => [...x.slice(-5000), l])} onProblem={(p) => setProblems((x) => [...x.slice(-200), p])} /></div>
          <div className="card fx-log">
            <h2>{t("studio.bottom.output")}</h2>
            <pre className="st-output">{log.join("\n") || t("studio.output.empty")}</pre>
            {problems.length > 0 && <ul className="st-problems">{problems.map((p, i) => <li key={i}><b>{p.file}:{p.line}</b> {p.message}</li>)}</ul>}
          </div>
        </div>
      )}
    </section>
  );
}
