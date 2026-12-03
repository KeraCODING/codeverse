// Ghost Agents: describe a goal, pick a lead role, optionally let an architect split it into steps
// for a team of roles and a reviewer check the result. Output is text and code you save yourself.
import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useSettings } from "../../core/settings/SettingsContext";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { fs, isTauri, useWorkspace, errorText, errorCode, type Entry } from "../studio/api";
import { loadConfig } from "../mentor/store";
import { ROLES, cancelRun, codeBlocks, giveConsent, isActive, needsConsent, startRun, useRuns, type Role, type Run } from "./engine";
import { Markdownish } from "./Markdownish";
import "./agents.css";

const SKIP = new Set(["node_modules", ".git", "target", "dist", "build", ".next", "__pycache__", ".venv", "bin", "obj"]);

async function projectTree(limit = 300): Promise<string> {
  const out: string[] = [];
  const queue = [""];
  while (queue.length && out.length < limit) {
    let items: Entry[] = [];
    try { items = await fs.list(queue.shift()!); } catch { continue; }
    for (const e of items) {
      if (e.isDir) { if (!SKIP.has(e.name)) queue.push(e.path); } else out.push(e.path);
    }
  }
  return out.join("\n");
}

export default function AgentsPage() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const ws = useWorkspace();
  const runs = useRuns();
  const [goal, setGoal] = useState("");
  const [lead, setLead] = useState<Role>("coder");
  const [team, setTeam] = useState(true);
  const [review, setReview] = useState(true);
  const [withTree, setWithTree] = useState(true);
  const [extra, setExtra] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const cfg = loadConfig();
  const shown = runs.find((r) => r.id === open) ?? runs[0] ?? null;

  async function go(consented = false) {
    if (!goal.trim()) return;
    if (!consented && needsConsent(cfg)) return setConsent(true);
    setMsg(null);
    const context = [ws && withTree ? `Project "${ws.name}" files:\n${await projectTree()}` : "", extra.trim()].filter(Boolean).join("\n\n");
    const p = startRun({ goal: goal.trim(), context, lead, team, review, language: settings.uiLocale });
    setOpen(null);
    void p.catch((e) => setMsg(errorText(e)));
  }

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.agents.title")}</h1><p className="muted">{t("module.agents.desc")}</p></header>
      {!isTauri() && <div className="banner">{t("mentor.desktopOnly")}</div>}
      <div className="banner small">{t("ag.safety")}</div>
      <div className="card ag-form">
        <label className="field"><span>{t("ag.goal")}</span><textarea rows={3} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={t("ag.goalPh")} /></label>
        <div className="row wrap" style={{ gap: 12 }}>
          <label className="field"><span>{t("ag.lead")}</span><select value={lead} onChange={(e) => setLead(e.target.value as Role)}>{ROLES.map((r) => <option key={r} value={r}>{t(`ag.role.${r}`)}</option>)}</select></label>
          <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={team} onChange={(e) => setTeam(e.target.checked)} />{t("ag.team")}</label>
          <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} />{t("ag.review")}</label>
          <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={withTree} disabled={!ws} onChange={(e) => setWithTree(e.target.checked)} />{ws ? t("ag.withTree", { name: ws.name }) : t("lab.needProject")}</label>
        </div>
        <details><summary className="small">{t("ag.extra")}</summary><textarea className="mono" rows={6} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={t("ag.extraPh")} /></details>
        <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
          <button type="button" className="btn primary" disabled={!goal.trim() || !isTauri()} onClick={() => void go()}>{t("ag.start")}</button>
          <span className="small muted">{t("ag.using", { provider: t(`mentor.provider.${cfg.provider}`), model: cfg.model })}</span>
          <a className="small" href="#/observatory">{t("module.observatory.title")} →</a>
        </div>
        {msg && <p className="small st-warn">{msg}</p>}
      </div>

      <div className="ag-layout">
        <ul className="ag-runs">
          {runs.length === 0 && <li className="muted small">{t("ag.none")}</li>}
          {runs.map((r) => (
            <li key={r.id}><button type="button" aria-pressed={shown?.id === r.id} onClick={() => setOpen(r.id)}>
              <span className={`ag-dot ag-${r.status}`} aria-hidden="true" /><b>{r.goal.slice(0, 70)}</b>
              <span className="small muted">{t(`ag.status.${r.status}`)} · {new Date(r.createdAt).toLocaleString()}</span>
            </button></li>
          ))}
        </ul>
        {shown && <RunView run={shown} />}
      </div>

      <ConfirmDialog open={consent} title={t("mentor.consentTitle", { name: t(`mentor.provider.${cfg.provider}`) })} body={t("mentor.consentBody")} confirmLabel={t("mentor.consentYes")} cancelLabel={t("common.cancel")}
        onConfirm={() => { setConsent(false); giveConsent(cfg); void go(true); }} onClose={() => setConsent(false)} />
    </section>
  );
}

function RunView({ run }: { run: Run }) {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [note, setNote] = useState<string | null>(null);

  async function saveBlock(path: string | null, code: string) {
    if (!ws) return setNote(t("lab.needProject"));
    const target = window.prompt(t("ag.savePath"), path ?? "")?.trim().replace(/\\/g, "/").replace(/^\/+/, "");
    if (!target) return;
    try {
      let exists = false;
      try { await fs.read(target); exists = true; } catch (e) { exists = errorCode(e) === "conflict"; }
      if (exists && !window.confirm(t("ag.overwrite", { path: target }))) return;
      const parts = target.split("/").slice(0, -1);
      for (let i = 1; i <= parts.length; i++) await fs.create(parts.slice(0, i).join("/"), true).catch(() => {});
      await fs.write(target, code.endsWith("\n") ? code : `${code}\n`, null);
      setNote(t("studio.saved", { name: target }));
    } catch (e) {
      setNote(errorText(e));
    }
  }

  return (
    <div className="card ag-run">
      <div className="row between wrap">
        <h2>{run.goal.slice(0, 120)}</h2>
        {isActive(run.id) && <button type="button" className="btn small" onClick={() => cancelRun(run.id)}>{t("common.cancel")}</button>}
      </div>
      <p className="small muted">{t(`ag.status.${run.status}`)} · {run.provider} · {run.model}{run.error ? ` · ${run.error}` : ""}</p>
      {note && <p className="small" role="status">{note}</p>}
      {run.status === "planning" && <p className="muted">{t("ag.planning")}</p>}
      <ol className="ag-steps">
        {run.steps.map((s, i) => (
          <li key={i} data-status={s.status}>
            <div className="row between"><b>{s.title}</b><span className="small muted">{t(`ag.role.${s.role}`)} · {t(`ag.step.${s.status}`)}{s.endedAt && s.startedAt ? ` · ${((s.endedAt - s.startedAt) / 1000).toFixed(1)} s` : ""}</span></div>
            {s.error && <p className="small st-warn">{s.error}</p>}
            {s.output && <Markdownish text={s.output} />}
            {s.status === "done" && codeBlocks(s.output).map((b, j) => (
              <div key={j} className="row wrap ag-block-tools">
                <code className="small">{b.path ?? `${b.lang} #${j + 1}`}</code>
                <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(b.code)}>{t("mentor.copy")}</button>
                <button type="button" className="btn small" disabled={!ws} onClick={() => void saveBlock(b.path, b.code)}>{t("ag.save")}</button>
              </div>
            ))}
          </li>
        ))}
      </ol>
    </div>
  );
}
