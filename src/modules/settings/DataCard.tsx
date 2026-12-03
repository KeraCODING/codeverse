// Data & backup, updates and the first-run tour.
import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useSettings } from "../../core/settings/SettingsContext";
import { ToggleField } from "../../ui/fields";
import { invoke, isTauri, openLink, errorText } from "../studio/api";
import { collectBackup, parseBackup, restoreLocal } from "../../app/backup";
import { RELEASES_PAGE, checkForUpdate } from "../../app/BackgroundJobs";
import { replayOnboarding } from "../../app/Onboarding";

export function DataCard() {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const [msg, setMsg] = useState<string | null>(null);
  const [upd, setUpd] = useState<string | null>(null);
  const version = async () => { try { return await (await import("@tauri-apps/api/app")).getVersion(); } catch { return "?"; } };

  const exportBackup = async () => {
    const { save } = await import("@tauri-apps/plugin-dialog");
    const path = await save({ defaultPath: `GhostCoder-backup-${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: "GhostCoder backup", extensions: ["json"] }] });
    if (!path) return;
    try {
      await invoke("backup_write", { path, json: JSON.stringify(collectBackup(settings, await version()), null, 1) });
      setMsg(t("data.saved", { path }));
    } catch (e) { setMsg(errorText(e)); }
  };
  const importBackup = async () => {
    const { open } = await import("@tauri-apps/plugin-dialog");
    const path = await open({ multiple: false, filters: [{ name: "GhostCoder backup", extensions: ["json"] }] });
    if (typeof path !== "string") return;
    try {
      const b = parseBackup(await invoke<string>("backup_read", { path }));
      if (!b) return setMsg(t("data.invalid"));
      if (!window.confirm(t("data.restoreConfirm", { date: b.createdAt }))) return;
      const n = restoreLocal(b);
      await update(b.settings);
      setMsg(t("data.restored", { n }));
    } catch (e) { setMsg(errorText(e)); }
  };
  return (
    <div className="card section" id="s-data">
      <h2>{t("data.title")}</h2>
      <p className="muted small">{t("data.intro")}</p>
      <div className="row wrap" style={{ gap: 8 }}>
        <button type="button" className="btn" disabled={!isTauri()} onClick={() => void exportBackup()}>{t("data.export")}</button>
        <button type="button" className="btn" disabled={!isTauri()} onClick={() => void importBackup()}>{t("data.import")}</button>
      </div>
      {msg && <p className="small" role="status">{msg}</p>}
      <ToggleField label={t("data.auto")} hint={t("data.autoHint")} value={settings.autoBackup} onChange={(v) => void update({ autoBackup: v })} />
      <ToggleField label={t("update.auto")} hint={t("update.autoHint")} value={settings.checkUpdates} onChange={(v) => void update({ checkUpdates: v })} />
      <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
        <button type="button" className="btn small" disabled={!isTauri()} onClick={() => void checkForUpdate().then((u) => setUpd(!u ? t("update.unknown") : u.newer ? t("update.available", { v: u.latest }) : t("update.latest", { v: u.current })))}>{t("update.check")}</button>
        <button type="button" className="btn small" onClick={() => void openLink(RELEASES_PAGE)}>{t("update.releases")}</button>
        {upd && <span className="small">{upd}</span>}
      </div>
      <button type="button" className="btn small" onClick={replayOnboarding}>{t("onb.replay")}</button>
    </div>
  );
}
