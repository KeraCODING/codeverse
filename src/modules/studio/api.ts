// Ghost Code Studio client. The backend validates every path, recipe, shell and provider;
// this file only forwards ids and relative paths.
import { useSyncExternalStore } from "react";

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
/** Android / iOS build: no terminals, builds, Git or folder picker; projects live in the app's storage. */
export const isMobile = () => typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
let projectsDir: Promise<string> | null = null;
export const mobileProjectsDir = () => (projectsDir ??= invoke<string>("mobile_projects_dir"));

async function core() {
  return import("@tauri-apps/api/core");
}
export async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  return (await core()).invoke<T>(cmd, args);
}
export async function channel<T>(onMessage: (m: T) => void) {
  const { Channel } = await core();
  const ch = new Channel<T>();
  ch.onmessage = onMessage;
  return ch;
}
export function errorText(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}
export function errorCode(e: unknown): string | null {
  return e && typeof e === "object" && "code" in e ? String((e as { code: unknown }).code) : null;
}

export interface Entry { name: string; path: string; isDir: boolean; size: number }
export interface TextFile { path: string; content: string; modifiedMs: number }
export interface SearchHit { path: string; line: number; text: string }
export interface Workspace { root: string; name: string }
export interface Recipe { id: string; stack: string; action: string; label: string; tool: string; args: string[]; note: string | null }
export interface Detection { stacks: string[]; recipes: Recipe[] }
export interface ToolStatus { tool: string; installed: boolean; version: string | null; path: string | null }
export interface Artifact { path: string; size: number }
export type BuildEvent =
  | { kind: "line"; stream: string; text: string }
  | { kind: "problem"; file: string; line: number; message: string }
  | { kind: "done"; code: number | null; cancelled: boolean; durationMs: number; artifacts: Artifact[] };
export interface ShellInfo { id: string; name: string }
export type TermEvent = { kind: "data"; data: string } | { kind: "exit" };
export interface GitFile { path: string; index: string; worktree: string }
export interface GitStatus { isRepo: boolean; branch: string | null; upstream: string | null; ahead: number; behind: number; files: GitFile[] }
export interface GitCommit { hash: string; author: string; date: string; subject: string }

export const fs = {
  list: (rel: string) => invoke<Entry[]>("fs_list", { rel }),
  read: (rel: string) => invoke<TextFile>("fs_read", { rel }),
  write: (rel: string, content: string, expectedMs?: number | null) => invoke<number>("fs_write", { rel, content, expectedMs: expectedMs ?? null }),
  create: (rel: string, dir: boolean) => invoke<void>("fs_create", { rel, dir }),
  rename: (from: string, to: string) => invoke<void>("fs_rename", { from, to }),
  trash: (rel: string) => invoke<void>("fs_trash", { rel }),
  search: (query: string) => invoke<SearchHit[]>("fs_search", { query }),
  reveal: (rel: string) => invoke<void>("fs_reveal", { rel }),
};
export const git = {
  status: () => invoke<GitStatus>("git_status"),
  diff: (path: string, staged: boolean) => invoke<string>("git_diff", { path, staged }),
  stage: (paths: string[], add: boolean) => invoke<void>("git_stage", { paths, add }),
  commit: (message: string) => invoke<string>("git_commit", { message }),
  log: (n = 50) => invoke<GitCommit[]>("git_log", { n }),
  branches: () => invoke<string[]>("git_branches"),
  checkout: (branch: string, create: boolean) => invoke<void>("git_checkout", { branch, create }),
  init: () => invoke<void>("git_init"),
  sync: (push: boolean) => invoke<string>("git_sync", { push }),
};
export const openLink = (url: string) => (isTauri() ? invoke<void>("open_link", { url }) : Promise.resolve(void window.open(url, "_blank", "noopener")));

export async function pickFolder(title: string): Promise<string | null> {
  const { open } = await import("@tauri-apps/plugin-dialog");
  const r = await open({ directory: true, multiple: false, title });
  return typeof r === "string" ? r : null;
}

// ---------------- workspace store (shared by Studio, Project Factory, Mentor, HUD) ----------------
const RECENT = "gc.studio.recent";
let current: Workspace | null = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());

export function recentWorkspaces(): Workspace[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT) ?? "[]") as unknown;
    return Array.isArray(v) ? (v as Workspace[]).filter((w) => w && typeof w.root === "string" && typeof w.name === "string").slice(0, 10) : [];
  } catch {
    return [];
  }
}
function remember(w: Workspace) {
  try {
    localStorage.setItem(RECENT, JSON.stringify([w, ...recentWorkspaces().filter((x) => x.root !== w.root)].slice(0, 10)));
  } catch {
    /* storage blocked */
  }
}
export function forgetWorkspace(root: string) {
  try {
    localStorage.setItem(RECENT, JSON.stringify(recentWorkspaces().filter((x) => x.root !== root)));
  } catch {
    /* storage blocked */
  }
  notify();
}
export async function openWorkspace(dir: string): Promise<Workspace> {
  const w = await invoke<Workspace>("studio_open", { dir });
  current = w;
  remember(w);
  notify();
  return w;
}
export async function createProject(parent: string, name: string, template: string): Promise<Workspace> {
  const w = await invoke<Workspace>("scaffold_create", { parent, name, template });
  current = w;
  remember(w);
  notify();
  return w;
}
export function closeWorkspace() {
  current = null;
  void invoke("studio_close").catch(() => {});
  notify();
}
export const getWorkspace = () => current;
export function useWorkspace(): Workspace | null {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => current,
    () => null,
  );
}

export const TEMPLATES = ["react-vite", "html", "node-cli", "python", "rust", "csharp", "cpp-cmake", "go"] as const;

/** Language id for a file name (drives syntax highlighting and the status bar). */
export function languageOf(path: string): string {
  const name = path.split("/").pop()?.toLowerCase() ?? "";
  const ext = name.includes(".") ? name.split(".").pop()! : name;
  const map: Record<string, string> = {
    js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "jsx", ts: "typescript", mts: "typescript", tsx: "tsx",
    py: "python", rs: "rust", c: "cpp", h: "cpp", cpp: "cpp", cc: "cpp", hpp: "cpp", cxx: "cpp", cs: "csharp", java: "java", kt: "java",
    go: "go", php: "php", html: "html", htm: "html", vue: "html", svelte: "html", css: "css", scss: "css", less: "css",
    json: "json", jsonc: "json", md: "markdown", markdown: "markdown", yml: "yaml", yaml: "yaml", toml: "toml",
    xml: "xml", svg: "xml", csproj: "xml", sql: "sql", sh: "shell", bash: "shell", ps1: "powershell", bat: "shell", dockerfile: "shell", makefile: "shell",
  };
  return map[ext] ?? "text";
}
