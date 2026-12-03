// Docs Vault storage: your own offline documentation (imported files and notes) in IndexedDB,
// so large manuals fit without filling localStorage. Search is local and instant.

export interface VaultDoc { id: string; title: string; kind: "md" | "txt" | "html" | "code"; source: string; text: string; tags: string[]; added: number; updated: number }

const DB = "ghostcoder-docs";
const STORE = "docs";
const MAX_FILE = 5 * 1024 * 1024;

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const q = f(db.transaction(STORE, mode).objectStore(STORE));
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
export const listDocs = async () => ((await tx<VaultDoc[]>("readonly", (s) => s.getAll() as IDBRequest<VaultDoc[]>)) ?? []).sort((a, b) => b.updated - a.updated);
export const putDoc = (d: VaultDoc) => tx("readwrite", (s) => s.put(d));
export const deleteDoc = (id: string) => tx("readwrite", (s) => s.delete(id));

export function htmlToText(html: string): string {
  const d = new DOMParser().parseFromString(html, "text/html");
  d.querySelectorAll("script,style,noscript").forEach((n) => n.remove());
  d.querySelectorAll("br,p,div,li,h1,h2,h3,h4,h5,h6,tr,pre").forEach((n) => n.append("\n"));
  return (d.body?.textContent ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

export function kindOf(name: string): VaultDoc["kind"] {
  if (/\.(md|markdown|mdx)$/i.test(name)) return "md";
  if (/\.html?$/i.test(name)) return "html";
  if (/\.(txt|log|rst|adoc)$/i.test(name)) return "txt";
  return "code";
}
export const IMPORTABLE = /\.(md|markdown|mdx|txt|rst|adoc|log|html?|json|ya?ml|toml|ts|tsx|js|jsx|py|rs|go|java|kt|cs|c|h|cpp|hpp|php|rb|swift|sql|sh|ps1|css|scss|xml)$/i;

export async function fileToDoc(f: File): Promise<VaultDoc | null> {
  if (f.size > MAX_FILE || !IMPORTABLE.test(f.name)) return null;
  const raw = await f.text();
  const kind = kindOf(f.name);
  const now = Date.now();
  return {
    id: `d${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
    title: (kind === "md" ? raw.match(/^#\s+(.+)$/m)?.[1] : kind === "html" ? raw.match(/<title>([^<]+)<\/title>/i)?.[1] : null)?.trim() || f.name,
    kind,
    source: (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name,
    text: kind === "html" ? htmlToText(raw) : raw,
    tags: [],
    added: now,
    updated: now,
  };
}

export interface Hit { doc: VaultDoc; score: number; line: number; snippet: string }
/** All words must appear; title and tag matches rank first; each hit carries the first matching line. */
export function searchDocs(docs: VaultDoc[], query: string): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return [];
  const out: Hit[] = [];
  for (const doc of docs) {
    const hay = `${doc.title}\n${doc.tags.join(" ")}\n${doc.text}`.toLowerCase();
    if (!words.every((w) => hay.includes(w))) continue;
    const title = doc.title.toLowerCase();
    let score = words.reduce((a, w) => a + (title.includes(w) ? 10 : 0) + (doc.tags.some((t) => t.toLowerCase().includes(w)) ? 6 : 0) + Math.min(5, hay.split(w).length - 1), 0);
    const lines = doc.text.split("\n");
    let line = lines.findIndex((l) => l.toLowerCase().includes(words[0]));
    if (line < 0) line = 0;
    else score += 1;
    out.push({ doc, score, line: line + 1, snippet: (lines[line] ?? "").trim().slice(0, 200) });
  }
  return out.sort((a, b) => b.score - a.score);
}
