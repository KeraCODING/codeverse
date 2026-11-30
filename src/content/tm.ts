import type { Locale } from "../core/settings/schema";

// Translation memory: Azerbaijani source text → translation, per locale. Content written as
// { az, en } keeps working as before; when the reader's language is missing, the memory fills it.
// Loaded lazily (one JSON chunk per locale) the first time that locale is shown.
const memory: Partial<Record<Locale, Record<string, string>>> = {};
const loading = new Map<Locale, Promise<void>>();

export function tmLookup(locale: Locale, az: string | undefined): string | undefined {
  return az ? memory[locale]?.[az] : undefined;
}
export const tmLoaded = (locale: Locale) => locale === "az" || !!memory[locale];

export function loadTM(locale: Locale): Promise<void> {
  if (tmLoaded(locale)) return Promise.resolve();
  let p = loading.get(locale);
  if (!p) {
    const importers: Record<Exclude<Locale, "az">, () => Promise<{ default: Record<string, string> }>> = {
      en: () => import("./tm/en.json"),
      tr: () => import("./tm/tr.json"),
      ru: () => import("./tm/ru.json"),
    };
    p = importers[locale as Exclude<Locale, "az">]()
      .then((m) => void (memory[locale] = m.default))
      .catch(() => void (memory[locale] = {}));
    loading.set(locale, p);
  }
  return p;
}

/** Tests and tools: install a memory synchronously. */
export function setTM(locale: Locale, map: Record<string, string>) {
  memory[locale] = map;
}
