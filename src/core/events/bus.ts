// App-wide event bus for REAL activity (builds, tests, AI answers, Git, saves, projects).
// Ghost Pulse, the Visual Timeline, the Living Dashboard and the Mini HUD all listen to it,
// so nothing they show is invented. Events are also kept locally (offline) for the timeline.

export type GhostEventType =
  | "project.open" | "project.create" | "file.save" | "file.create" | "file.delete"
  | "build.start" | "build.ok" | "build.fail" | "build.cancel"
  | "test.start" | "test.ok" | "test.fail"
  | "ai.start" | "ai.done" | "ai.error"
  | "git.commit" | "git.branch" | "git.sync"
  | "terminal.open";

export interface GhostEvent {
  id: string;
  type: GhostEventType;
  at: number; // epoch ms
  project?: string;
  title: string;
  detail?: string;
}

type Listener = (e: GhostEvent) => void;
const listeners = new Set<Listener>();
const KEY = "gc.timeline";
const MAX = 2000;
let channel: BroadcastChannel | null = null;
try {
  channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("ghostcoder-events") : null;
  channel?.addEventListener("message", (m) => listeners.forEach((l) => l(m.data as GhostEvent)));
} catch {
  channel = null;
}

export function loadEvents(): GhostEvent[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? (v as GhostEvent[]).filter((e) => e && typeof e.type === "string" && typeof e.at === "number") : [];
  } catch {
    return [];
  }
}

export function clearEvents(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

export function emit(type: GhostEventType, title: string, extra: { project?: string; detail?: string } = {}): GhostEvent {
  const e: GhostEvent = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, type, at: Date.now(), title: title.slice(0, 200), ...extra };
  if (e.detail) e.detail = e.detail.slice(0, 2000);
  try {
    const all = loadEvents();
    all.push(e);
    localStorage.setItem(KEY, JSON.stringify(all.slice(-MAX)));
  } catch {
    /* storage full or blocked: still notify live listeners */
  }
  listeners.forEach((l) => l(e));
  try {
    channel?.postMessage(e); // other windows (Mini HUD) hear it too
  } catch {
    /* ignore */
  }
  return e;
}

export function onEvent(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
