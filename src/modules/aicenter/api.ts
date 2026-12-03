// AI Control Center client: Tauri commands (detection, launch, system) and the local Ollama HTTP API.
// Nothing here talks to the internet except an Ollama model download the user starts explicitly.

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type AppKind = "desktop" | "cli" | "local_runtime";

export interface DetectedApp {
  id: string;
  key: string;
  name: string;
  kind: AppKind;
  platform: string;
  wslDistro: string | null;
  path: string;
  version: string | null;
  detector: string;
}

export interface ScanResult {
  platform: string;
  apps: DetectedApp[];
  errors: string[];
  durationMs: number;
}

export interface SystemSnapshot {
  osName: string | null;
  osVersion: string | null;
  hostName: string | null;
  arch: string;
  platform: string;
  cpuCount: number;
  cpuUsagePercent: number;
  memoryTotalBytes: number;
  memoryUsedBytes: number;
  uptimeSecs: number;
}

/** Backend errors arrive as `{ code, message }`. */
export interface BackendError {
  code: string;
  message: string;
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

export const scanTools = () => invoke<ScanResult>("ai_scan");
export const launchTool = (id: string) => invoke<number | null>("ai_launch", { id });
export const systemSnapshot = () => invoke<SystemSnapshot>("ai_system");

export function errorText(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as BackendError).message);
  return String(e);
}

// ---------------- Ollama (local, http://127.0.0.1:11434) ----------------

export const OLLAMA_URL = "http://127.0.0.1:11434";

export interface OllamaModel {
  name: string;
  size: number;
  modifiedAt: string;
  family: string | null;
  parameterSize: string | null;
  quantization: string | null;
}

async function httpFetch(input: string, init?: RequestInit): Promise<Response> {
  // The desktop app goes through the Tauri HTTP plugin (no CORS); the browser preview uses fetch.
  const f = isTauri() ? (await import("@tauri-apps/plugin-http")).fetch : window.fetch.bind(window);
  return f(input, init);
}

/** Returns the Ollama version, or null when no server answers within the timeout. */
export async function ollamaVersion(timeoutMs = 1500): Promise<string | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await httpFetch(`${OLLAMA_URL}/api/version`, { signal: ctl.signal });
    if (!r.ok) return null;
    const j = (await r.json()) as { version?: string };
    return j.version ?? "?";
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function ollamaModels(): Promise<OllamaModel[]> {
  const r = await httpFetch(`${OLLAMA_URL}/api/tags`);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = (await r.json()) as {
    models?: { name: string; size: number; modified_at: string; details?: { family?: string; parameter_size?: string; quantization_level?: string } }[];
  };
  return (j.models ?? [])
    .map((m) => ({
      name: m.name,
      size: m.size,
      modifiedAt: m.modified_at,
      family: m.details?.family ?? null,
      parameterSize: m.details?.parameter_size ?? null,
      quantization: m.details?.quantization_level ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function ollamaDelete(name: string): Promise<void> {
  const r = await httpFetch(`${OLLAMA_URL}/api/delete`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: name }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
}

export interface PullProgress {
  status: string;
  completed: number;
  total: number;
}

/** Parses one NDJSON line of /api/pull. Unknown or partial lines return null. */
export function parsePullLine(line: string): (PullProgress & { error?: string }) | null {
  const s = line.trim();
  if (!s) return null;
  try {
    const j = JSON.parse(s) as { status?: string; completed?: number; total?: number; error?: string };
    if (j.error) return { status: "error", completed: 0, total: 0, error: j.error };
    return { status: j.status ?? "", completed: j.completed ?? 0, total: j.total ?? 0 };
  } catch {
    return null;
  }
}

/** Valid Ollama model reference: name[:tag], optionally namespace/name. No spaces or URLs. */
export function isValidModelName(name: string): boolean {
  return /^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)?(:[a-z0-9][a-z0-9._-]*)?$/i.test(name) && name.length <= 100;
}

/** Streams a model download. Resolves when Ollama reports success; rejects on error or abort. */
export async function ollamaPull(name: string, onProgress: (p: PullProgress) => void, signal: AbortSignal): Promise<void> {
  if (!isValidModelName(name)) throw new Error("invalid model name");
  const r = await httpFetch(`${OLLAMA_URL}/api/pull`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: name, stream: true }),
    signal,
  });
  if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}`);
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let ok = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const p = parsePullLine(buf.slice(0, nl));
      buf = buf.slice(nl + 1);
      if (!p) continue;
      if (p.error) throw new Error(p.error);
      if (p.status === "success") ok = true;
      onProgress(p);
    }
  }
  const last = parsePullLine(buf);
  if (last?.error) throw new Error(last.error);
  if (last?.status === "success") ok = true;
  if (!ok) throw new Error("download ended before Ollama reported success");
}

// ---------------- Recommendations ----------------

export interface ModelSuggestion {
  name: string;
  approxGb: number; // download size, approximate
  minRamGb: number;
  role: "coder" | "general" | "small";
}

/** Small, widely used local models. Approximate sizes; the download itself is the source of truth. */
export const MODEL_SUGGESTIONS: readonly ModelSuggestion[] = [
  { name: "qwen2.5-coder:1.5b", approxGb: 1.0, minRamGb: 4, role: "coder" },
  { name: "llama3.2:3b", approxGb: 2.0, minRamGb: 8, role: "general" },
  { name: "qwen2.5-coder:7b", approxGb: 4.7, minRamGb: 16, role: "coder" },
  { name: "gemma3:1b", approxGb: 0.8, minRamGb: 4, role: "small" },
];

/** Suggestions that fit the machine's RAM, largest first (best quality the machine can hold). */
export function suggestModels(totalRamBytes: number): ModelSuggestion[] {
  const gb = totalRamBytes / 1024 ** 3;
  return MODEL_SUGGESTIONS.filter((m) => m.minRamGb <= Math.max(gb, 4)).sort((a, b) => b.approxGb - a.approxGb);
}

export function formatBytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const u = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / 1024 ** i).toFixed(i >= 3 ? 1 : 0)} ${u[i]}`;
}

// ---------------- Agent roles ----------------

export const AGENT_ROLES = ["planner", "architect", "researcher", "coder", "reviewer", "debugger", "tester", "refactor", "docs", "build"] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];
export type RoleAssignments = Partial<Record<AgentRole, string>>;

const ROLES_KEY = "gc.ai.roles";
const FAV_KEY = "gc.ai.favorites";

export function loadRoles(): RoleAssignments {
  try {
    const raw = JSON.parse(localStorage.getItem(ROLES_KEY) ?? "{}") as Record<string, unknown>;
    const out: RoleAssignments = {};
    for (const r of AGENT_ROLES) if (typeof raw[r] === "string" && isValidModelName(raw[r] as string)) out[r] = raw[r] as string;
    return out;
  } catch {
    return {};
  }
}

export function saveRoles(r: RoleAssignments): void {
  try {
    localStorage.setItem(ROLES_KEY, JSON.stringify(r));
  } catch {
    /* storage blocked */
  }
}

export function loadFavorites(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && /^[0-9a-f]{16}$/.test(x)) : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(ids));
  } catch {
    /* storage blocked */
  }
}
