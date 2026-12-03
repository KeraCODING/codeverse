// Full backup of everything GhostCoder keeps on this computer: settings plus the local data
// (notes, progress, favourites, timeline, dashboard, themes, mentor history…). API keys are
// NOT included — they live in the operating system's credential store.
import type { Settings } from "../core/settings/schema";

export const BACKUP_FORMAT = "ghostcoder-backup/1";
const PREFIXES = ["gc.", "cv.", "codeverse"];

export interface Backup { format: string; createdAt: string; appVersion: string; settings: Partial<Settings>; local: Record<string, string> }

export function collectBackup(settings: Settings, appVersion: string): Backup {
  const local: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && PREFIXES.some((p) => k.startsWith(p))) local[k] = localStorage.getItem(k) ?? "";
    }
  } catch {
    /* storage blocked */
  }
  return { format: BACKUP_FORMAT, createdAt: new Date().toISOString(), appVersion, settings, local };
}

/** Validates a backup file; returns null when it is not a GhostCoder backup. */
export function parseBackup(text: string): Backup | null {
  try {
    const v = JSON.parse(text) as Backup;
    if (v?.format !== BACKUP_FORMAT || typeof v.local !== "object" || !v.local) return null;
    const local: Record<string, string> = {};
    for (const [k, val] of Object.entries(v.local)) if (PREFIXES.some((p) => k.startsWith(p)) && typeof val === "string") local[k] = val;
    return { ...v, local, settings: typeof v.settings === "object" && v.settings ? v.settings : {} };
  } catch {
    return null;
  }
}

export function restoreLocal(b: Backup): number {
  let n = 0;
  for (const [k, v] of Object.entries(b.local)) {
    try {
      localStorage.setItem(k, v);
      n++;
    } catch {
      /* quota */
    }
  }
  return n;
}

/** "1.2.10" > "1.2.9": numeric, part by part; a leading "v" is ignored. */
export function isNewer(latest: string, current: string): boolean {
  const p = (s: string) => s.replace(/^v/i, "").split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const a = p(latest);
  const b = p(current);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}
