/// <reference lib="webworker" />
// A persistent in-memory SQLite database for the Database Studio. It lives as long as the
// worker does; the page can reset it, export it as bytes or import a database file.
import initSqlJs, { type Database } from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";

let db: Database | null = null;
const MAX_ROWS = 1000;

type Msg =
  | { id: number; type: "exec"; sql: string }
  | { id: number; type: "reset"; seed: string }
  | { id: number; type: "export" }
  | { id: number; type: "import"; bytes: Uint8Array };

async function ensure(seed?: string) {
  if (db && seed === undefined) return db;
  const SQL = await initSqlJs({ locateFile: () => wasmUrl, useOldExtensionFunctions: false });
  db?.close();
  db = new SQL.Database();
  db.exec("PRAGMA foreign_keys = ON;");
  if (seed) db.exec(seed);
  return db;
}

self.onmessage = async (ev: MessageEvent<Msg>) => {
  const m = ev.data;
  try {
    if (m.type === "reset") {
      await ensure(m.seed);
      postMessage({ id: m.id, ok: true });
      return;
    }
    const d = await ensure();
    if (m.type === "exec") {
      const before = Number(d.exec("SELECT total_changes()")[0].values[0][0]);
      const t0 = performance.now();
      const res = d.exec(m.sql);
      const ms = performance.now() - t0;
      let truncated = false;
      const results = res.map((r) => {
        if (r.values.length > MAX_ROWS) truncated = true;
        return { columns: r.columns, values: r.values.slice(0, MAX_ROWS), total: r.values.length };
      });
      const after = Number(d.exec("SELECT total_changes()")[0].values[0][0]);
      postMessage({ id: m.id, ok: true, results, changes: after - before, ms, truncated });
    } else if (m.type === "export") {
      postMessage({ id: m.id, ok: true, bytes: d.export() });
    } else if (m.type === "import") {
      const SQL = await initSqlJs({ locateFile: () => wasmUrl, useOldExtensionFunctions: false });
      db?.close();
      db = new SQL.Database(m.bytes);
      postMessage({ id: m.id, ok: true });
    }
  } catch (e) {
    postMessage({ id: m.id, ok: false, error: e instanceof Error ? e.message : String(e) });
  }
};
