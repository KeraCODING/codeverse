import type { L } from "./types";

/** Short-hand for localised text: l("az", "en", "tr?", "ru?"). Missing locales fall back via `tx`. */
export const l = (az: string, en: string, tr?: string, ru?: string): L => ({ az, en, ...(tr ? { tr } : {}), ...(ru ? { ru } : {}) });
