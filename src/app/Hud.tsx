// Ghost Mini HUD: a small always-on-top window (opened from the top bar or the tray) with live,
// real data only: CPU, RAM, the open project, the last build/test and AI activity.
import { useEffect, useState } from "react";
import { useI18n } from "../core/i18n/i18n";
import { GhostMark } from "../ui/brand/GhostMark";
import { loadEvents, onEvent, type GhostEvent } from "../core/events/bus";
import { invoke } from "../modules/studio/api";
import { ollamaVersion } from "../modules/aicenter/api";
import { nextPulse } from "./GhostPulse";
import "./hud-window.css";

interface Sys { cpuUsagePercent: number; memoryTotalBytes: number; memoryUsedBytes: number; cpuCount: number }
const last = (types: string[]) => [...loadEvents()].reverse().find((e) => types.some((t) => e.type.startsWith(t))) ?? null;

export function Hud() {
  const { t, formatDateTime } = useI18n();
  const [sys, setSys] = useState<Sys | null>(null);
  const [build, setBuild] = useState<GhostEvent | null>(() => last(["build.", "test."]));
  const [ai, setAi] = useState<GhostEvent | null>(() => last(["ai."]));
  const [project, setProject] = useState<GhostEvent | null>(() => last(["project."]));
  const [ollama, setOllama] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(() => Number(localStorage.getItem("gc.hud.opacity") ?? 92));
  useEffect(() => {
    document.documentElement.classList.add("is-hud");
    const tick = () => void invoke<Sys>("ai_system").then(setSys, () => {});
    tick();
    const a = window.setInterval(tick, 2000);
    const b = window.setInterval(() => void ollamaVersion().then(setOllama), 15000);
    void ollamaVersion().then(setOllama);
    const off = onEvent((e) => {
      if (e.type.startsWith("build.") || e.type.startsWith("test.")) setBuild(e);
      else if (e.type.startsWith("ai.")) setAi(e);
      else if (e.type.startsWith("project.")) setProject(e);
    });
    return () => (window.clearInterval(a), window.clearInterval(b), off());
  }, []);
  const mem = sys ? Math.round((sys.memoryUsedBytes / sys.memoryTotalBytes) * 100) : 0;
  const state = (e: GhostEvent | null) => (e ? nextPulse(e) ?? "idle" : "idle");
  return (
    <div className="hud" style={{ opacity: opacity / 100 }} data-tauri-drag-region>
      <header data-tauri-drag-region>
        <GhostMark size={18} />
        <b data-tauri-drag-region>GhostCoder</b>
        <input type="range" min={40} max={100} value={opacity} aria-label={t("hud.opacity")} onChange={(e) => { setOpacity(+e.target.value); localStorage.setItem("gc.hud.opacity", e.target.value); }} />
        <button type="button" aria-label={t("common.close")} onClick={() => void import("@tauri-apps/api/window").then((w) => w.getCurrentWindow().close())}>×</button>
      </header>
      <div className="hud-row"><span>CPU</span><div className="hud-bar"><i style={{ width: `${sys?.cpuUsagePercent ?? 0}%` }} /></div><em>{sys ? Math.round(sys.cpuUsagePercent) : "–"}%</em></div>
      <div className="hud-row"><span>RAM</span><div className="hud-bar"><i style={{ width: `${mem}%` }} /></div><em>{sys ? mem : "–"}%</em></div>
      <div className="hud-line" title={project?.detail}><span>{t("hud.project")}</span><b>{project?.project ?? project?.title ?? "—"}</b></div>
      <div className="hud-line" data-state={state(build)}><span>{t("hud.build")}</span><b>{build ? `${t(`pulse.${state(build)}`)} · ${build.title}` : "—"}</b></div>
      <div className="hud-line" data-state={state(ai)}><span>AI</span><b>{ollama ? `Ollama ${ollama}` : t("hud.noLocalAi")}{ai ? ` · ${formatDateTime(ai.at)}` : ""}</b></div>
    </div>
  );
}
