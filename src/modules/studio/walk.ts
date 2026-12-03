// Reads the text files of the open project (breadth-first, skipping dependencies and build output).
import { fs, type Entry } from "./api";

export const HEAVY_DIRS = new Set(["node_modules", ".git", "target", "dist", "build", ".next", "__pycache__", ".venv", "venv", "bin", "obj", "out", ".gradle", ".idea", ".vs", "vendor"]);

export async function walkProject(opts: { test: RegExp; maxFiles?: number; maxBytes?: number; onProgress?: (n: number) => void }): Promise<{ path: string; text: string }[]> {
  const max = opts.maxFiles ?? 2000;
  const out: { path: string; text: string }[] = [];
  const queue = [""];
  while (queue.length && out.length < max) {
    let items: Entry[] = [];
    try {
      items = await fs.list(queue.shift()!);
    } catch {
      continue;
    }
    for (const e of items) {
      if (e.isDir) {
        if (!HEAVY_DIRS.has(e.name)) queue.push(e.path);
      } else if (opts.test.test(e.name) && e.size <= (opts.maxBytes ?? 512 * 1024)) {
        try {
          out.push({ path: e.path, text: (await fs.read(e.path)).content });
          opts.onProgress?.(out.length);
        } catch {
          /* binary or unreadable */
        }
      }
    }
  }
  return out;
}
