import { useEffect, useSyncExternalStore } from "react";

// Recent activity, favourites and in-app notifications. Small, per-device lists kept in
// localStorage (falls back to memory when storage is unavailable). Shared by every module.

export interface ActivityItem {
  module: string;
  id: string;
  title: string;
  href: string;
  at: number;
}
export interface Favorite {
  href: string;
  title: string;
  module: string;
}
export interface Notice {
  id: string;
  title: string;
  body?: string;
  href?: string;
  at: number;
  read: boolean;
}

const KEYS = { activity: "cv.activity", favorites: "cv.favorites", notices: "cv.notices" } as const;
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    raw = memory.get(key) ?? null;
  }
  let v = fallback;
  try {
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) v = parsed as T;
    }
  } catch {
    /* corrupted entry: start fresh */
  }
  cache.set(key, v);
  return v;
}
function write<T>(key: string, value: T) {
  cache.set(key, value);
  const s = JSON.stringify(value);
  try {
    localStorage.setItem(key, s);
  } catch {
    memory.set(key, s);
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// ---------------------------------------------------------------- activity
export function recordActivity(item: Omit<ActivityItem, "at">) {
  const list = read<ActivityItem[]>(KEYS.activity, []).filter((x) => x.href !== item.href);
  write(KEYS.activity, [{ ...item, at: Date.now() }, ...list].slice(0, 40));
}
export const getActivity = () => read<ActivityItem[]>(KEYS.activity, []);
export const useRecent = () => useSyncExternalStore(subscribe, getActivity, getActivity);

/** Records "the user opened X" once per mount (and when the item changes). */
export function useActivity(module: string, id: string, title: string, href = `#/${module}/${id}`) {
  useEffect(() => {
    if (title) recordActivity({ module, id, title, href });
  }, [module, id, title, href]);
}

// ---------------------------------------------------------------- favourites
export const getFavorites = () => read<Favorite[]>(KEYS.favorites, []);
export const useFavorites = () => useSyncExternalStore(subscribe, getFavorites, getFavorites);
export const isFavorite = (href: string) => getFavorites().some((f) => f.href === href);
export function toggleFavorite(f: Favorite) {
  const list = getFavorites();
  write(KEYS.favorites, list.some((x) => x.href === f.href) ? list.filter((x) => x.href !== f.href) : [f, ...list].slice(0, 60));
}

// ---------------------------------------------------------------- notifications
export const getNotices = () => read<Notice[]>(KEYS.notices, []);
export const useNotices = () => useSyncExternalStore(subscribe, getNotices, getNotices);
export function notify(n: Omit<Notice, "id" | "at" | "read">) {
  const list = getNotices();
  write(KEYS.notices, [{ ...n, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), read: false }, ...list].slice(0, 50));
}
export const markAllRead = () => write(KEYS.notices, getNotices().map((x) => ({ ...x, read: true })));
export const clearNotices = () => write(KEYS.notices, []);

/** Test helper: forget cached values (each test starts clean). */
export function _resetActivityCache() {
  cache.clear();
  memory.clear();
}
