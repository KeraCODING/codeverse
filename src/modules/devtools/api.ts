// Developer Tools client. The backend decides what can be launched; the UI only sends ids,
// a folder the user picked and, for Visual Studio, a solution file the user picked.

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export type ToolKind = "ide" | "editor" | "shell" | "terminal" | "wsl";

export interface DevTool {
  id: string;
  kind: ToolKind;
  name: string;
  version: string | null;
  path: string | null;
  installed: boolean;
  opensDir: boolean;
  opensFiles: string[];
  distro: string | null;
}

async function invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args);
}

// Last detection, shared with the Ctrl+K palette so it does not re-scan on every open.
let cache: DevTool[] | null = null;
export const cachedTools = () => cache;
export const detectTools = () =>
  invoke<DevTool[]>("devtools_detect").then((list) => {
    cache = list;
    return list;
  });
export const launchTool = (id: string, cwd?: string | null, file?: string | null) =>
  invoke<number>("devtools_launch", { req: { id, cwd: cwd ?? null, file: file ?? null } });

export async function pickFolder(title: string): Promise<string | null> {
  const { open } = await import("@tauri-apps/plugin-dialog");
  const r = await open({ directory: true, multiple: false, title });
  return typeof r === "string" ? r : null;
}

export async function pickFile(title: string, exts: string[]): Promise<string | null> {
  const { open } = await import("@tauri-apps/plugin-dialog");
  const r = await open({ directory: false, multiple: false, title, filters: [{ name: "Visual Studio", extensions: exts }] });
  return typeof r === "string" ? r : null;
}

export function errorText(e: unknown): string {
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return String(e);
}

/** Display order: IDEs and editors, terminals and shells, then WSL (Kali first). */
const ORDER: Record<ToolKind, number> = { ide: 0, editor: 1, terminal: 2, shell: 3, wsl: 4 };
export function sortTools(list: DevTool[]): DevTool[] {
  return [...list].sort(
    (a, b) =>
      ORDER[a.kind] - ORDER[b.kind] ||
      Number(b.installed) - Number(a.installed) ||
      Number(/kali/i.test(b.name)) - Number(/kali/i.test(a.name)) ||
      a.name.localeCompare(b.name),
  );
}

export function visibleTools(list: DevTool[], showMissing: boolean): DevTool[] {
  return sortTools(showMissing ? list : list.filter((t) => t.installed));
}

// ---- remembered working folders (this computer only) ----
const RECENT_KEY = "gc.devtools.recent";
const MISSING_KEY = "gc.devtools.showMissing";

export function loadRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length < 1024).slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function rememberFolder(list: string[], dir: string): string[] {
  const next = [dir, ...list.filter((d) => d !== dir)].slice(0, 6);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked */
  }
  return next;
}

export function loadShowMissing(): boolean {
  try {
    return localStorage.getItem(MISSING_KEY) !== "false";
  } catch {
    return true;
  }
}

export function saveShowMissing(v: boolean): void {
  try {
    localStorage.setItem(MISSING_KEY, String(v));
  } catch {
    /* storage blocked */
  }
}

/** Where to get a missing tool. Official pages only; GhostCoder never installs anything itself. */
export const INSTALL_HELP: Record<string, { url: string; command?: string }> = {
  vs: { url: "https://visualstudio.microsoft.com/downloads/" },
  vscode: { url: "https://code.visualstudio.com/download" },
  pwsh: { url: "https://learn.microsoft.com/powershell/scripting/install/installing-powershell-on-windows", command: "winget install --id Microsoft.PowerShell --source winget" },
  wt: { url: "https://aka.ms/terminal", command: "winget install --id Microsoft.WindowsTerminal --source winget" },
  kali: { url: "https://www.kali.org/docs/wsl/wsl-preparations/", command: "wsl --install -d kali-linux" },
};

export function helpKey(t: DevTool): string | null {
  if (t.id.startsWith("vs:")) return "vs";
  if (t.id === "wsl:kali-missing") return "kali";
  return t.id in INSTALL_HELP ? t.id : null;
}
