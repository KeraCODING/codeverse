import { useCallback, useEffect, useState } from "react";

const memory = new Map<string, string>();

function readRaw(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function writeRaw(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}
function parse<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

/**
 * A JSON value kept in localStorage (per device), shared live between every component that
 * uses the same key. Falls back to memory when storage is unavailable.
 */
export function useLocalState<T>(key: string, initial: T): [T, (v: T | ((old: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => parse(readRaw(key), initial));
  useEffect(() => {
    const on = (e: Event) => {
      if ((e as CustomEvent<string>).detail === key) setValue(parse(readRaw(key), initial));
    };
    addEventListener("cv-local", on);
    return () => removeEventListener("cv-local", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback(
    (v: T | ((old: T) => T)) => {
      const current = parse(readRaw(key), initial);
      const next = typeof v === "function" ? (v as (o: T) => T)(current) : v;
      writeRaw(key, JSON.stringify(next));
      dispatchEvent(new CustomEvent("cv-local", { detail: key }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [value, set];
}
