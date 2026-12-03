// Ghost State Matrix: one live table of every subsystem's real state, each with a check you can
// re-run and a link to where it is fixed. Values come from the backend and local storage.
import { useCallback, useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useSettings } from "../../core/settings/SettingsContext";
import { invoke, isTauri, useWorkspace, git, errorText } from "../studio/api";
import { ollamaVersion, systemSnapshot, formatBytes } from "../aicenter/api";
import { loadConfig, isLocal } from "../mentor/store";
import { SHORTCUTS, comboOf } from "../../core/shortcuts";
import { isRecording, loadBox } from "../../core/blackbox";
import { loadEvents } from "../../core/events/bus";
import { activeThemeId } from "../themes/engine";
import { useRuns, isActive } from "../agents/engine";
import { storageUsage } from "./usage";

type Level = "ok" | "warn" | "off" | "error";
interface Row { id: string; group: string; level: Level; value: string; detail?: string; href?: string }

export default function StateMatrixPage() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const ws = useWorkspace();
  const runs = useRuns();
  const [rows, setRows] = useState<Row[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const check = useCallback(async () => {
    setBusy(true);
    const out: Row[] = [];
    const desktop = isTauri();
    const add = (r: Row) => out.push(r);
    // Runtime
    if (desktop) {
      try {
        const s = await systemSnapshot();
        add({ id: "backend", group: "runtime", level: "ok", value: `${s.osName ?? s.platform} ${s.osVersion ?? ""}`.trim(), detail: `CPU ${s.cpuUsagePercent.toFixed(0)}% · RAM ${formatBytes(s.memoryTotalBytes)}` });
      } catch (e) {
        add({ id: "backend", group: "runtime", level: "error", value: errorText(e) });
      }
    } else add({ id: "backend", group: "runtime", level: "off", value: t("lab.browserOnly") });
    add({ id: "network", group: "runtime", level: navigator.onLine ? "ok" : "warn", value: navigator.onLine ? t("top.online") : t("top.offline") });
    // Workspace
    add({ id: "workspace", group: "project", level: ws ? "ok" : "off", value: ws?.name ?? "—", detail: ws?.root, href: "#/studio" });
    if (desktop && ws) {
      try {
        const g = await git.status();
        add({ id: "git", group: "project", level: g.isRepo ? (g.files.length ? "warn" : "ok") : "off", value: g.isRepo ? `${g.branch ?? "?"} · ${g.files.length}` : t("git.notRepo"), detail: g.upstream ? `${g.upstream} ↑${g.ahead} ↓${g.behind}` : t("git.noUpstream"), href: "#/studio" });
      } catch (e) {
        add({ id: "git", group: "project", level: "error", value: errorText(e) });
      }
      try {
        const tools = await invoke<{ tool: string; installed: boolean }[]>("build_toolchain");
        const miss = tools.filter((x) => !x.installed).map((x) => x.tool);
        add({ id: "toolchain", group: "project", level: miss.length ? "warn" : "ok", value: `${tools.length - miss.length}/${tools.length}`, detail: miss.length ? t("factory.missingTool", { tool: miss.join(", ") }) : undefined, href: "#/devtools" });
      } catch {
        add({ id: "toolchain", group: "project", level: "off", value: "—" });
      }
    }
    if (desktop) {
      try {
        const sh = await invoke<{ name: string }[]>("term_shells");
        add({ id: "terminals", group: "project", level: sh.length ? "ok" : "warn", value: String(sh.length), detail: sh.map((x) => x.name).join(", "), href: "#/devtools" });
      } catch {
        add({ id: "terminals", group: "project", level: "off", value: "—" });
      }
    }
    // AI
    const cfg = loadConfig();
    const ov = await ollamaVersion();
    add({ id: "ollama", group: "ai", level: ov ? "ok" : "off", value: ov ? `Ollama ${ov}` : t("hud.noLocalAi"), href: "#/aicenter" });
    let keyOk: boolean | null = null;
    if (desktop && !isLocal(cfg)) keyOk = await invoke<boolean>("ai_key_has", { provider: cfg.provider }).catch(() => false);
    add({ id: "mentor", group: "ai", level: isLocal(cfg) ? (ov || cfg.provider === "compatible" ? "ok" : "warn") : keyOk ? "ok" : "warn", value: `${t(`mentor.provider.${cfg.provider}`)} · ${cfg.model}`, detail: !isLocal(cfg) && !keyOk ? t("mentor.needKey") : undefined });
    const running = runs.filter((r) => isActive(r.id)).length;
    add({ id: "agents", group: "ai", level: running ? "ok" : "off", value: `${running} / ${runs.length}`, href: "#/observatory" });
    // Data
    const entries: [string, string][] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        entries.push([k, localStorage.getItem(k) ?? ""]);
      }
    } catch {
      /* blocked */
    }
    const usage = storageUsage(entries);
    const total = usage.reduce((a, [, n]) => a + n, 0);
    add({ id: "storage", group: "data", level: total > 4_500_000 ? "warn" : "ok", value: formatBytes(total), detail: usage.slice(0, 5).map(([g, n]) => `${g} ${formatBytes(n)}`).join(" · ") });
    const day = (k: string) => { try { return localStorage.getItem(k) ?? "—"; } catch { return "—"; } };
    add({ id: "backup", group: "data", level: settings.autoBackup ? "ok" : "off", value: settings.autoBackup ? day("gc.job.backup") : t("common.off"), href: "#/settings?section=data" });
    add({ id: "updates", group: "data", level: settings.checkUpdates ? "ok" : "off", value: settings.checkUpdates ? day("gc.job.update") : t("common.off"), href: "#/settings?section=data" });
    add({ id: "timeline", group: "data", level: "ok", value: String(loadEvents().length), href: "#/timeline" });
    const box = loadBox();
    const errs = box.filter((e) => e.kind === "error" || e.kind === "rejection").length;
    add({ id: "blackbox", group: "data", level: !isRecording() ? "off" : errs ? "warn" : "ok", value: `${box.length}`, detail: errs ? t("bb.errorsN", { n: errs }) : undefined, href: "#/blackbox" });
    // Interface
    add({ id: "locale", group: "ui", level: "ok", value: settings.uiLocale.toUpperCase() });
    add({ id: "theme", group: "ui", level: "ok", value: activeThemeId() ? `${t("module.themes.title")}: ${activeThemeId()}` : `${settings.theme}`, href: "#/themes" });
    add({ id: "motion", group: "ui", level: settings.motion === "none" ? "off" : "ok", value: t(`motion.${settings.motion}`) });
    add({ id: "coderain", group: "ui", level: settings.codeRain ? "ok" : "off", value: settings.codeRain ? `${settings.codeRainStyle} · ${settings.codeRainOpacity}%` : t("common.off") });
    const custom = SHORTCUTS.filter((s) => comboOf(s.id) !== s.combo).length;
    add({ id: "shortcuts", group: "ui", level: "ok", value: t("sm.custom", { n: custom }), href: "#/settings?section=shortcuts" });
    setRows(out);
    setAt(Date.now());
    setBusy(false);
  }, [settings, ws, runs, t]);

  useEffect(() => {
    void check();
    const id = window.setInterval(() => !document.hidden && void check(), 15000);
    return () => window.clearInterval(id);
  }, [check]);

  const groups = ["runtime", "project", "ai", "data", "ui"];
  const count = (l: Level) => rows.filter((r) => r.level === l).length;
  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.statematrix.title")}</h1><p className="muted">{t("module.statematrix.desc")}</p></header>
      <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
        <button type="button" className="btn small primary" disabled={busy} onClick={() => void check()}>{t("studio.refresh")}</button>
        {(["ok", "warn", "error", "off"] as Level[]).map((l) => <span key={l} className={`sm-pill sm-${l}`}>{t(`sm.level.${l}`)}: {count(l)}</span>)}
        {at && <span className="small muted">{new Date(at).toLocaleTimeString()}</span>}
      </div>
      {groups.map((g) => (
        <div key={g} className="card">
          <h2>{t(`sm.group.${g}`)}</h2>
          <table className="lab-table sm-table">
            <tbody>
              {rows.filter((r) => r.group === g).map((r) => (
                <tr key={r.id}>
                  <td><span className={`sm-dot sm-${r.level}`} aria-label={t(`sm.level.${r.level}`)} /> {t(`sm.row.${r.id}`)}</td>
                  <td><b>{r.value}</b>{r.detail && <div className="small muted">{r.detail}</div>}</td>
                  <td>{r.href && <a className="small" href={r.href}>{t("sm.open")} →</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
      <style>{`.sm-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}.sm-ok{background:var(--success,#3ecf8e)}.sm-warn{background:var(--warning,#e0b45c)}.sm-error{background:var(--error,#ef5b6b)}.sm-off{background:var(--muted)}
        .sm-pill{padding:2px 8px;border-radius:999px;font-size:12px;color:#0b0915}.sm-pill.sm-off{color:var(--text)}.sm-table td:first-child{width:30%}.sm-table td:last-child{width:90px;text-align:right}`}</style>
    </section>
  );
}
