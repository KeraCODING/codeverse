// Quiet background work, each optional in Settings:
// * a daily automatic backup into the app's data folder (keeps 7);
// * one update check per day against the project's GitHub Releases (never downloads by itself).
import { useEffect } from "react";
import { useSettings } from "../core/settings/SettingsContext";
import { useI18n } from "../core/i18n/i18n";
import { notify } from "../core/activity/activity";
import { invoke, isTauri } from "../modules/studio/api";
import { collectBackup, isNewer } from "./backup";
import { applyActiveTheme } from "../modules/themes/engine";

export const RELEASES_API = "https://api.github.com/repos/knownns/codeverse/releases/latest";
export const RELEASES_PAGE = "https://github.com/knownns/codeverse/releases/latest";

async function appVersion(): Promise<string> {
  try {
    return await (await import("@tauri-apps/api/app")).getVersion();
  } catch {
    return "0.0.0";
  }
}

export async function checkForUpdate(): Promise<{ latest: string; current: string; newer: boolean } | null> {
  try {
    const { fetch } = await import("@tauri-apps/plugin-http");
    const r = await fetch(RELEASES_API, { headers: { Accept: "application/vnd.github+json" } });
    if (!r.ok) return null;
    const j = (await r.json()) as { tag_name?: string };
    const current = await appVersion();
    const latest = (j.tag_name ?? "").replace(/^v/i, "");
    return latest ? { latest, current, newer: isNewer(latest, current) } : null;
  } catch {
    return null; // offline: try again another day
  }
}

const once = (key: string): boolean => {
  const day = new Date().toISOString().slice(0, 10);
  try {
    if (localStorage.getItem(key) === day) return false;
    localStorage.setItem(key, day);
  } catch {
    /* storage blocked */
  }
  return true;
};

export function BackgroundJobs() {
  const { settings } = useSettings();
  const { t } = useI18n();
  // A custom theme from the Theme Creator is layered over the base theme after every change.
  useEffect(() => {
    const id = requestAnimationFrame(applyActiveTheme);
    return () => cancelAnimationFrame(id);
  }, [settings.theme, settings.accent]);
  useEffect(() => {
    if (!isTauri()) return;
    const id = window.setTimeout(async () => {
      if (settings.autoBackup && once("gc.job.backup")) {
        const json = JSON.stringify(collectBackup(settings, await appVersion()));
        void invoke("backup_auto", { json }).catch(() => {});
      }
      if (settings.checkUpdates && navigator.onLine && once("gc.job.update")) {
        const u = await checkForUpdate();
        if (u?.newer) notify({ title: t("update.available", { v: u.latest }), body: t("update.availableBody", { v: u.current }), href: "#/settings" });
      }
    }, 8000); // after start-up, so it never slows the first screen
    return () => window.clearTimeout(id);
  }, [settings, t]);
  return null;
}
