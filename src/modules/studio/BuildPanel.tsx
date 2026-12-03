// Project Factory panel: what this project is, which tools it needs, and its build/test steps.
// A step runs only when the user presses it; scripts of a project need a one-time approval.
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { emit } from "../../core/events/bus";
import { setProjectStacks } from "../../ui/fx/rainConfig";
import { askMentor } from "../mentor/store";
import { channel, errorText, fs, invoke, useWorkspace, type Artifact, type BuildEvent, type Detection, type Recipe, type ToolStatus } from "./api";

const APPROVED = "gc.factory.approved";
const approved = (root: string) => {
  try {
    return (JSON.parse(localStorage.getItem(APPROVED) ?? "[]") as string[]).includes(root);
  } catch {
    return false;
  }
};
const approve = (root: string) => {
  try {
    const v = JSON.parse(localStorage.getItem(APPROVED) ?? "[]") as string[];
    localStorage.setItem(APPROVED, JSON.stringify([...new Set([...v, root])].slice(-200)));
  } catch {
    /* storage blocked */
  }
};

interface Props {
  onStart: () => void;
  onLine: (line: string) => void;
  onProblem: (p: { file: string; line: number; message: string }) => void;
}

export function BuildPanel(p: Props) {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [det, setDet] = useState<Detection | null>(null);
  const [tools, setTools] = useState<ToolStatus[]>([]);
  const [running, setRunning] = useState<{ id: number; recipe: Recipe } | null>(null);
  const [last, setLast] = useState<{ ok: boolean; cancelled: boolean; ms: number; label: string; artifacts: Artifact[] } | null>(null);
  const [ask, setAsk] = useState<Recipe | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const tail = useRef<string[]>([]);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const d = await invoke<Detection>("build_detect");
      setDet(d);
      setProjectStacks(d.stacks);
      setTools(await invoke<ToolStatus[]>("build_toolchain", { tools: [...new Set(d.recipes.map((r) => r.tool))] }));
    } catch (e) {
      setErr(errorText(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load, ws?.root]);

  const start = async (r: Recipe) => {
    if (!ws) return;
    if (!approved(ws.root)) return setAsk(r);
    setLast(null);
    tail.current = [];
    p.onStart();
    p.onLine(`> ${r.tool} ${r.args.join(" ")}`);
    const isTest = r.action === "test";
    emit(isTest ? "test.start" : "build.start", r.label, { project: ws.name });
    const ch = await channel<BuildEvent>((m) => {
      if (m.kind === "line") {
        p.onLine(m.text);
        tail.current = [...tail.current.slice(-79), m.text];
      } else if (m.kind === "problem") p.onProblem(m);
      else {
        setRunning(null);
        const ok = m.code === 0;
        setLast({ ok, cancelled: m.cancelled, ms: m.durationMs, label: r.label, artifacts: m.artifacts });
        p.onLine(m.cancelled ? `■ ${t("factory.cancelled")}` : `${ok ? "✓" : "✗"} ${t("factory.exit", { code: String(m.code ?? "?"), s: (m.durationMs / 1000).toFixed(1) })}`);
        emit(m.cancelled ? "build.cancel" : isTest ? (ok ? "test.ok" : "test.fail") : ok ? "build.ok" : "build.fail", r.label, { project: ws.name, detail: ok ? m.artifacts.map((a) => a.path).join("\n") : tail.current.slice(-15).join("\n") });
      }
    });
    try {
      const id = await invoke<number>("build_run", { recipeId: r.id, onEvent: ch });
      setRunning({ id, recipe: r });
    } catch (e) {
      p.onLine(`✗ ${errorText(e)}`);
      emit("build.fail", r.label, { project: ws.name, detail: errorText(e) });
    }
  };

  const tool = (name: string) => tools.find((x) => x.tool === name);
  const groups = ["install", "build", "test", "run", "package"] as const;

  return (
    <div className="st-build">
      {err && <div className="banner warn">{err}</div>}
      {det && (
        <>
          <p className="small muted">{det.stacks.length ? t("factory.detected", { stacks: det.stacks.join(", ") }) : t("factory.none")}</p>
          {groups.map((g) => {
            const rs = det.recipes.filter((r) => r.action === g);
            if (!rs.length) return null;
            return (
              <div key={g} className="st-build-group">
                <h4>{t(`factory.action.${g}`)}</h4>
                {rs.map((r) => {
                  const ts = tool(r.tool);
                  return (
                    <div key={r.id} className="st-recipe">
                      <button type="button" className="btn small" disabled={!!running || ts?.installed === false} onClick={() => void start(r)} title={r.note ?? undefined}>▶ {r.label}</button>
                      {ts && !ts.installed && <span className="small st-warn">{t("factory.missingTool", { tool: r.tool })}</span>}
                    </div>
                  );
                })}
              </div>
            );
          })}
          <details className="small">
            <summary>{t("factory.toolchain")}</summary>
            <ul className="st-tools">
              {tools.map((x) => <li key={x.tool}><b>{x.tool}</b> {x.installed ? <span className="muted">{x.version ?? "✓"}</span> : <span className="st-warn">{t("factory.notInstalled")}</span>}</li>)}
            </ul>
          </details>
          <button type="button" className="btn small" onClick={() => void load()} disabled={!!running}>{t("factory.redetect")}</button>
        </>
      )}
      {running && (
        <div className="st-running" role="status">
          <span className="st-spin" aria-hidden="true" /> {running.recipe.label}
          <button type="button" className="btn small" onClick={() => void invoke("build_cancel", { id: running.id })}>{t("common.cancel")}</button>
        </div>
      )}
      {last && (
        <div className={`st-result ${last.ok ? "ok" : "fail"}`} role="status">
          <b>{last.cancelled ? t("factory.cancelled") : last.ok ? t("factory.ok") : t("factory.failed")}</b> · {last.label} · {(last.ms / 1000).toFixed(1)} s
          {last.artifacts.length > 0 && (
            <ul>{last.artifacts.map((a) => <li key={a.path}><button type="button" className="linklike" onClick={() => void fs.reveal(a.path)}>{a.path}</button> <span className="muted">({(a.size / 1048576).toFixed(1)} MB)</span></li>)}</ul>
          )}
          {!last.ok && !last.cancelled && (
            <button type="button" className="btn small" onClick={() => askMentor(t("factory.askFix"), { title: last.label, language: "text", code: tail.current.slice(-60).join("\n") })}>
              {t("factory.askMentor")}
            </button>
          )}
        </div>
      )}
      <ConfirmDialog
        open={!!ask}
        title={t("factory.approveTitle")}
        body={t("factory.approveBody", { cmd: ask ? `${ask.tool} ${ask.args.join(" ")}` : "", folder: ws?.root ?? "" })}
        confirmLabel={t("factory.approve")}
        cancelLabel={t("common.cancel")}
        onConfirm={() => {
          const r = ask;
          setAsk(null);
          if (ws && r) {
            approve(ws.root);
            void start(r);
          }
        }}
        onClose={() => setAsk(null)}
      />
    </div>
  );
}
