import SessionWorker from "./session.worker?worker";

export interface QueryResult {
  columns: string[];
  values: unknown[][];
  total: number;
}
export interface ExecResult {
  ok: boolean;
  results: QueryResult[];
  changes: number;
  ms: number;
  truncated: boolean;
  error?: string;
}

/** Seed data: a small shop (users, products, orders, order_items) plus a 5 000-row table for index exercises. */
export const SEED_SQL = `
CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, city TEXT, age INTEGER);
CREATE TABLE products (id INTEGER PRIMARY KEY, title TEXT NOT NULL, price REAL NOT NULL CHECK (price > 0), stock INTEGER NOT NULL DEFAULT 0);
CREATE TABLE orders (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new');
CREATE TABLE order_items (order_id INTEGER NOT NULL REFERENCES orders(id), product_id INTEGER NOT NULL REFERENCES products(id), qty INTEGER NOT NULL CHECK (qty > 0), PRIMARY KEY (order_id, product_id));
CREATE TABLE accounts (id INTEGER PRIMARY KEY, owner TEXT NOT NULL, balance INTEGER NOT NULL CHECK (balance >= 0));
INSERT INTO users VALUES (1,'Aysel','aysel@mail.az','Baku',24),(2,'Murad','murad@mail.az','Ganja',31),(3,'Leyla','leyla@mail.az','Baku',19),(4,'Elvin','elvin@mail.az','Shaki',NULL),(5,'Nigar','nigar@mail.az','Baku',27);
INSERT INTO products VALUES (1,'Notebook',12.5,40),(2,'Pen',2,300),(3,'Backpack',45,12),(4,'Lamp',30,0),(5,'Mug',8,55);
INSERT INTO orders VALUES (1,1,'2026-11-01','paid'),(2,1,'2026-11-03','shipped'),(3,2,'2026-11-05','paid'),(4,3,'2026-11-10','new'),(5,5,'2026-11-12','paid');
INSERT INTO order_items VALUES (1,1,2),(1,2,5),(2,5,1),(3,3,1),(4,1,1),(4,5,2),(5,2,10),(5,4,1);
INSERT INTO accounts VALUES (1,'Aysel',100),(2,'Murad',50);
CREATE TABLE events (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, kind TEXT NOT NULL, amount INTEGER NOT NULL);
WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 5000)
INSERT INTO events (user_id, kind, amount) SELECT (i * 7919) % 500 + 1, CASE i % 4 WHEN 0 THEN 'view' WHEN 1 THEN 'click' WHEN 2 THEN 'cart' ELSE 'buy' END, (i * 37) % 200 FROM n;
`;

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (v: unknown) => void>();
let ready: Promise<unknown> | null = null;

function spawn() {
  worker = new SessionWorker();
  worker.onmessage = (e: MessageEvent<{ id: number }>) => {
    const cb = pending.get(e.data.id);
    pending.delete(e.data.id);
    cb?.(e.data);
  };
  ready = call({ type: "reset", seed: SEED_SQL });
}

function call<T>(msg: Record<string, unknown>, timeoutMs = 8000): Promise<T> {
  const id = ++seq;
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      // A runaway query: kill the worker and start a fresh database.
      worker?.terminate();
      worker = null;
      resolve({ ok: false, error: `Stopped after ${timeoutMs / 1000} s — the database was reset.` } as T);
    }, timeoutMs);
    pending.set(id, (v) => {
      clearTimeout(timer);
      resolve(v as T);
    });
    worker!.postMessage({ ...msg, id });
  });
}

async function ensure() {
  if (!worker) spawn();
  await ready;
}

export async function execSql(sql: string): Promise<ExecResult> {
  await ensure();
  const r = await call<Partial<ExecResult> & { ok: boolean; error?: string }>({ type: "exec", sql });
  return { ok: r.ok, results: r.results ?? [], changes: r.changes ?? 0, ms: r.ms ?? 0, truncated: !!r.truncated, error: r.error };
}

export async function resetDb(seed = SEED_SQL) {
  if (!worker) spawn();
  await ready;
  ready = call({ type: "reset", seed });
  await ready;
}

export async function exportDb(): Promise<Uint8Array | null> {
  await ensure();
  const r = await call<{ ok: boolean; bytes?: Uint8Array }>({ type: "export" });
  return r.ok ? r.bytes! : null;
}

export async function importDb(bytes: Uint8Array) {
  await ensure();
  return call<{ ok: boolean; error?: string }>({ type: "import", bytes });
}

/** Turns "EXPLAIN QUERY PLAN" rows (id, parent, notused, detail) into a tree. */
export interface PlanNode {
  id: number;
  detail: string;
  children: PlanNode[];
}
export function planTree(rows: unknown[][]): PlanNode[] {
  const nodes = new Map<number, PlanNode>();
  const roots: PlanNode[] = [];
  for (const r of rows) {
    const n: PlanNode = { id: Number(r[0]), detail: String(r[3]), children: [] };
    nodes.set(n.id, n);
    const parent = nodes.get(Number(r[1]));
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  return roots;
}
export const usesIndex = (plan: PlanNode[]): boolean => plan.some((p) => /USING (COVERING )?INDEX|USING INTEGER PRIMARY KEY/.test(p.detail) || usesIndex(p.children));
export const hasFullScan = (plan: PlanNode[]): boolean => plan.some((p) => (/^SCAN /.test(p.detail) && !/USING/.test(p.detail)) || hasFullScan(p.children));
