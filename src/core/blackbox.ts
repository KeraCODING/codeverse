// Ghost Blackbox: a local flight recorder. It keeps the last entries of what happened in the app —
// real activity events, navigation, JavaScript errors and failed promises — so a problem can be
// traced afterwards. Nothing leaves this computer; recording can be turned off.
import { onEvent } from "./events/bus";

export type BoxKind = "event" | "nav" | "error" | "rejection" | "console" | "session";
export interface BoxEntry { at: number; kind: BoxKind; text: string; detail?: string }

const KEY = "gc.blackbox";
const ON_KEY = "gc.blackbox.on";
const MAX = 1500;
let buf: BoxEntry[] = [];
let timer = 0;
let installed = false;

export function loadBox(): BoxEntry[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as BoxEntry[];
    return Array.isArray(v) ? v.filter((e) => e && typeof e.at === "number" && typeof e.text === "string") : [];
  } catch {
    return [];
  }
}
export function isRecording(): boolean {
  try {
    return localStorage.getItem(ON_KEY) !== "0";
  } catch {
    return true;
  }
}
export function setRecording(on: boolean) {
  try {
    localStorage.setItem(ON_KEY, on ? "1" : "0");
  } catch {
    /* blocked */
  }
}
export function clearBox() {
  buf = [];
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* blocked */
  }
}
/** Keeps only the newest `max` entries (pure, tested). */
export function appendCapped<T>(list: T[], add: T[], max: number): T[] {
  const all = list.concat(add);
  return all.length > max ? all.slice(all.length - max) : all;
}

function flush() {
  timer = 0;
  if (!buf.length) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(appendCapped(loadBox(), buf, MAX)));
  } catch {
    /* storage full: drop this batch rather than break the app */
  }
  buf = [];
}
export function record(kind: BoxKind, text: string, detail?: string) {
  if (!isRecording()) return;
  buf.push({ at: Date.now(), kind, text: text.slice(0, 300), detail: detail?.slice(0, 4000) });
  if (!timer) timer = window.setTimeout(flush, 1500);
}

/** Starts recording once per window. */
export function installBlackbox() {
  if (installed || typeof window === "undefined" || location.hash.startsWith("#/hud")) return; // the HUD window would record everything twice
  installed = true;
  record("session", `GhostCoder started · ${navigator.userAgent.match(/Edg\/[\d.]+|Chrome\/[\d.]+/)?.[0] ?? ""}`);
  onEvent((e) => record("event", `${e.type}: ${e.title}`, [e.project, e.detail].filter(Boolean).join(" · ") || undefined));
  addEventListener("hashchange", () => record("nav", location.hash.slice(1) || "/"));
  addEventListener("error", (e) => record("error", e.message || "error", e.error?.stack ?? `${e.filename}:${e.lineno}:${e.colno}`));
  addEventListener("unhandledrejection", (e) => {
    const r = e.reason as { message?: string; stack?: string } | string;
    record("rejection", typeof r === "string" ? r : r?.message ?? String(r), typeof r === "object" ? r?.stack : undefined);
  });
  const orig = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    try {
      record("console", args.map((a) => (a instanceof Error ? a.message : typeof a === "string" ? a : JSON.stringify(a))).join(" ").slice(0, 300));
    } catch {
      /* never let logging break */
    }
    orig(...args);
  };
  addEventListener("pagehide", flush);
}
