// Small, faithful in-memory models of a document store (MongoDB-style shell) and a key-value
// store (Redis-style CLI) for learning their commands and data models offline.

type Doc = Record<string, unknown>;

// ------------------------------------------------------------------ Mongo-like
export class MiniMongo {
  collections = new Map<string, Doc[]>();
  private nextId = 1;

  constructor(seed: Record<string, Doc[]> = {}) {
    for (const [k, v] of Object.entries(seed)) this.collections.set(k, v.map((d) => ({ _id: this.id(), ...d })));
  }
  private id() {
    return `oid${String(this.nextId++).padStart(4, "0")}`;
  }
  private coll(name: string) {
    if (!this.collections.has(name)) this.collections.set(name, []);
    return this.collections.get(name)!;
  }

  static get(doc: Doc, path: string): unknown {
    return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Doc)[k] : undefined), doc);
  }

  static matches(doc: Doc, filter: Doc): boolean {
    for (const [key, cond] of Object.entries(filter)) {
      if (key === "$and") {
        if (!(cond as Doc[]).every((f) => MiniMongo.matches(doc, f))) return false;
        continue;
      }
      if (key === "$or") {
        if (!(cond as Doc[]).some((f) => MiniMongo.matches(doc, f))) return false;
        continue;
      }
      const v = MiniMongo.get(doc, key);
      if (cond && typeof cond === "object" && !Array.isArray(cond)) {
        for (const [op, arg] of Object.entries(cond as Doc)) {
          const a = arg as number;
          const ok =
            op === "$gt" ? (v as number) > a :
            op === "$gte" ? (v as number) >= a :
            op === "$lt" ? (v as number) < a :
            op === "$lte" ? (v as number) <= a :
            op === "$ne" ? v !== arg :
            op === "$eq" ? v === arg :
            op === "$in" ? (arg as unknown[]).includes(v) :
            op === "$nin" ? !(arg as unknown[]).includes(v) :
            op === "$exists" ? (v !== undefined) === arg :
            op === "$regex" ? new RegExp(String(arg), "i").test(String(v ?? "")) :
            (() => { throw new Error(`Unsupported operator ${op}`); })();
          if (!ok) return false;
        }
      } else if (Array.isArray(v) ? !v.includes(cond) : v !== cond) return false;
    }
    return true;
  }

  insertOne(c: string, doc: Doc) {
    const d = { _id: this.id(), ...doc };
    this.coll(c).push(d);
    return { acknowledged: true, insertedId: d._id };
  }
  insertMany(c: string, docs: Doc[]) {
    return { acknowledged: true, insertedIds: docs.map((d) => this.insertOne(c, d).insertedId) };
  }
  find(c: string, filter: Doc = {}, projection?: Doc, sort?: Doc, limit?: number) {
    let rows = this.coll(c).filter((d) => MiniMongo.matches(d, filter));
    if (sort) {
      const [[k, dir]] = Object.entries(sort);
      rows = [...rows].sort((a, b) => ((MiniMongo.get(a, k) as number) > (MiniMongo.get(b, k) as number) ? 1 : -1) * (dir === -1 ? -1 : 1));
    }
    if (limit) rows = rows.slice(0, limit);
    if (projection && Object.keys(projection).length) {
      const include = Object.entries(projection).filter(([, v]) => v).map(([k]) => k);
      rows = rows.map((d) => Object.fromEntries([...(projection._id === 0 ? [] : [["_id", d._id]]), ...include.filter((k) => k !== "_id").map((k) => [k, MiniMongo.get(d, k)])]));
    }
    return rows;
  }
  updateOne(c: string, filter: Doc, update: Doc) {
    const d = this.coll(c).find((x) => MiniMongo.matches(x, filter));
    if (!d) return { matchedCount: 0, modifiedCount: 0 };
    for (const [op, fields] of Object.entries(update)) {
      for (const [k, v] of Object.entries(fields as Doc)) {
        if (op === "$set") d[k] = v;
        else if (op === "$inc") d[k] = ((d[k] as number) ?? 0) + (v as number);
        else if (op === "$unset") delete d[k];
        else if (op === "$push") d[k] = [...((d[k] as unknown[]) ?? []), v];
        else throw new Error(`Unsupported update operator ${op}`);
      }
    }
    return { matchedCount: 1, modifiedCount: 1 };
  }
  deleteOne(c: string, filter: Doc) {
    const list = this.coll(c);
    const i = list.findIndex((x) => MiniMongo.matches(x, filter));
    if (i >= 0) list.splice(i, 1);
    return { deletedCount: i >= 0 ? 1 : 0 };
  }
  countDocuments(c: string, filter: Doc = {}) {
    return this.coll(c).filter((d) => MiniMongo.matches(d, filter)).length;
  }

  /** Executes one shell line like: db.users.find({ age: { $gt: 20 } }).sort({ age: -1 }).limit(2) */
  run(line: string): unknown {
    if (/^\s*show\s+collections\s*;?\s*$/.test(line)) return [...this.collections.keys()];
    const m = /^\s*db\.(\w+)\.([\s\S]+?)\s*;?\s*$/.exec(line);
    if (!m) throw new Error("Use the form db.collection.method(...) — e.g. db.users.find({})");
    const coll = m[1];
    const calls = splitCalls(m[2]);
    const args = (s: string): unknown[] => (s.trim() ? (parseLoose(`[${s}]`) as unknown[]) : []);
    const [method, argText] = calls[0];
    const a = args(argText);
    const mods = Object.fromEntries(calls.slice(1).map(([n, t]) => [n, args(t)[0]]));
    switch (method) {
      case "find":
        return this.find(coll, (a[0] as Doc) ?? {}, a[1] as Doc, mods.sort as Doc, mods.limit as number);
      case "findOne":
        return this.find(coll, (a[0] as Doc) ?? {}, a[1] as Doc, undefined, 1)[0] ?? null;
      case "insertOne":
        return this.insertOne(coll, a[0] as Doc);
      case "insertMany":
        return this.insertMany(coll, a[0] as Doc[]);
      case "updateOne":
        return this.updateOne(coll, a[0] as Doc, a[1] as Doc);
      case "deleteOne":
        return this.deleteOne(coll, a[0] as Doc);
      case "countDocuments":
        return this.countDocuments(coll, (a[0] as Doc) ?? {});
      default:
        throw new Error(`Unknown method ${method}`);
    }
  }
}

/** Splits "find({...}).sort({...}).limit(2)" into [name, argument text] pairs (quote- and bracket-aware). */
export function splitCalls(src: string): [string, string][] {
  const calls: [string, string][] = [];
  let i = 0;
  while (i < src.length) {
    const nm = /^\s*\.?(\w+)\(/.exec(src.slice(i));
    if (!nm) throw new Error(`Could not read "${src.slice(i)}"`);
    i += nm[0].length;
    const start = i;
    let depth = 1;
    let inStr: string | null = null;
    for (; i < src.length && depth > 0; i++) {
      const ch = src[i];
      if (inStr) {
        if (ch === inStr && src[i - 1] !== "\\") inStr = null;
        continue;
      }
      if (ch === '"' || ch === "'") inStr = ch;
      else if (ch === "(") depth++;
      else if (ch === ")") depth--;
    }
    if (depth) throw new Error("Missing ')'");
    calls.push([nm[1], src.slice(start, i - 1)]);
  }
  return calls;
}

/** JSON with unquoted keys, single quotes and trailing commas — like the Mongo shell accepts. */
export function parseLoose(src: string): unknown {
  let s = src.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (_, x: string) => JSON.stringify(x.replace(/\\'/g, "'")));
  s = s.replace(/([{,]\s*)(\$?[A-Za-z_][\w.]*)\s*:/g, '$1"$2":');
  s = s.replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(s);
}

// ------------------------------------------------------------------ Redis-like
export class MiniRedis {
  private data = new Map<string, string | string[] | Map<string, string> | Set<string>>();
  private expires = new Map<string, number>();
  now = 0; // simulated seconds

  tick(seconds: number) {
    this.now += seconds;
    this.sweep();
  }
  private sweep() {
    for (const [k, at] of this.expires) if (at <= this.now) {
      this.data.delete(k);
      this.expires.delete(k);
    }
  }
  run(line: string): string {
    this.sweep();
    const parts = line.match(/"[^"]*"|\S+/g)?.map((p) => p.replace(/^"|"$/g, "")) ?? [];
    const [cmd0, ...a] = parts;
    const cmd = (cmd0 ?? "").toUpperCase();
    const need = (n: number) => {
      if (a.length < n) throw new Error(`ERR wrong number of arguments for '${cmd.toLowerCase()}'`);
    };
    const typeErr = () => new Error("WRONGTYPE Operation against a key holding the wrong kind of value");
    const list = (k: string) => {
      const v = this.data.get(k) ?? [];
      if (!Array.isArray(v)) throw typeErr();
      return v;
    };
    switch (cmd) {
      case "SET":
        need(2);
        this.data.set(a[0], a[1]);
        this.expires.delete(a[0]);
        if (a[2]?.toUpperCase() === "EX") this.expires.set(a[0], this.now + Number(a[3]));
        return "OK";
      case "GET": {
        need(1);
        const v = this.data.get(a[0]);
        if (v === undefined) return "(nil)";
        if (typeof v !== "string") throw typeErr();
        return `"${v}"`;
      }
      case "DEL":
        need(1);
        return `(integer) ${a.filter((k) => this.data.delete(k)).length}`;
      case "EXISTS":
        need(1);
        return `(integer) ${a.filter((k) => this.data.has(k)).length}`;
      case "INCR":
      case "DECR":
      case "INCRBY": {
        need(1);
        const cur = this.data.get(a[0]) ?? "0";
        if (typeof cur !== "string" || !/^-?\d+$/.test(cur)) throw new Error("ERR value is not an integer or out of range");
        const by = cmd === "INCRBY" ? Number(a[1]) : cmd === "DECR" ? -1 : 1;
        const n = Number(cur) + by;
        this.data.set(a[0], String(n));
        return `(integer) ${n}`;
      }
      case "EXPIRE":
        need(2);
        if (!this.data.has(a[0])) return "(integer) 0";
        this.expires.set(a[0], this.now + Number(a[1]));
        return "(integer) 1";
      case "TTL":
        need(1);
        if (!this.data.has(a[0])) return "(integer) -2";
        return `(integer) ${this.expires.has(a[0]) ? this.expires.get(a[0])! - this.now : -1}`;
      case "LPUSH":
      case "RPUSH": {
        need(2);
        const l = list(a[0]);
        for (const v of a.slice(1)) cmd === "LPUSH" ? l.unshift(v) : l.push(v);
        this.data.set(a[0], l);
        return `(integer) ${l.length}`;
      }
      case "LPOP":
      case "RPOP": {
        need(1);
        const l = list(a[0]);
        const v = cmd === "LPOP" ? l.shift() : l.pop();
        if (!l.length) this.data.delete(a[0]);
        return v === undefined ? "(nil)" : `"${v}"`;
      }
      case "LRANGE": {
        need(3);
        const l = list(a[0]);
        const s = Number(a[1]), e = Number(a[2]);
        const out = l.slice(s < 0 ? l.length + s : s, e < 0 ? l.length + e + 1 : e + 1);
        return out.length ? out.map((v, i) => `${i + 1}) "${v}"`).join("\n") : "(empty array)";
      }
      case "HSET": {
        need(3);
        const h = this.data.get(a[0]) ?? new Map<string, string>();
        if (!(h instanceof Map)) throw typeErr();
        let added = 0;
        for (let i = 1; i + 1 < a.length; i += 2) {
          if (!h.has(a[i])) added++;
          h.set(a[i], a[i + 1]);
        }
        this.data.set(a[0], h);
        return `(integer) ${added}`;
      }
      case "HGET": {
        need(2);
        const h = this.data.get(a[0]);
        if (h === undefined) return "(nil)";
        if (!(h instanceof Map)) throw typeErr();
        return h.has(a[1]) ? `"${h.get(a[1])}"` : "(nil)";
      }
      case "HGETALL": {
        need(1);
        const h = this.data.get(a[0]);
        if (h === undefined) return "(empty array)";
        if (!(h instanceof Map)) throw typeErr();
        return [...h].flat().map((v, i) => `${i + 1}) "${v}"`).join("\n");
      }
      case "SADD": {
        need(2);
        const s = this.data.get(a[0]) ?? new Set<string>();
        if (!(s instanceof Set)) throw typeErr();
        const before = s.size;
        a.slice(1).forEach((v) => s.add(v));
        this.data.set(a[0], s);
        return `(integer) ${s.size - before}`;
      }
      case "SMEMBERS": {
        need(1);
        const s = this.data.get(a[0]);
        if (s === undefined) return "(empty array)";
        if (!(s instanceof Set)) throw typeErr();
        return [...s].sort().map((v, i) => `${i + 1}) "${v}"`).join("\n");
      }
      case "KEYS": {
        need(1);
        const re = new RegExp(`^${a[0].replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`);
        const ks = [...this.data.keys()].filter((k) => re.test(k)).sort();
        return ks.length ? ks.map((k, i) => `${i + 1}) "${k}"`).join("\n") : "(empty array)";
      }
      case "TYPE": {
        need(1);
        const v = this.data.get(a[0]);
        return v === undefined ? "none" : typeof v === "string" ? "string" : Array.isArray(v) ? "list" : v instanceof Map ? "hash" : "set";
      }
      case "FLUSHALL":
        this.data.clear();
        this.expires.clear();
        return "OK";
      default:
        throw new Error(`ERR unknown command '${cmd0 ?? ""}'`);
    }
  }
}

// ------------------------------------------------------------------ isolation levels
export type Isolation = "read-uncommitted" | "read-committed" | "repeatable-read" | "serializable";
export type Anomaly = "dirty-read" | "non-repeatable-read" | "phantom";

/** Which anomalies each isolation level allows (SQL standard). */
export const ALLOWS: Record<Isolation, Anomaly[]> = {
  "read-uncommitted": ["dirty-read", "non-repeatable-read", "phantom"],
  "read-committed": ["non-repeatable-read", "phantom"],
  "repeatable-read": ["phantom"],
  serializable: [],
};

export interface TxStep {
  who: "A" | "B";
  sql: string;
  result?: string;
}

/** A two-session timeline showing what B sees for a given anomaly at a given isolation level. */
export function txScenario(anomaly: Anomaly, level: Isolation): { steps: TxStep[]; happened: boolean } {
  const allowed = ALLOWS[level].includes(anomaly);
  if (anomaly === "dirty-read")
    return {
      happened: allowed,
      steps: [
        { who: "A", sql: "BEGIN;" },
        { who: "A", sql: "UPDATE accounts SET balance = 0 WHERE owner = 'Alice';" },
        { who: "B", sql: "SELECT balance FROM accounts WHERE owner = 'Alice';", result: allowed ? "0   ← uncommitted value!" : "100" },
        { who: "A", sql: "ROLLBACK;" },
        { who: "B", sql: "SELECT balance FROM accounts WHERE owner = 'Alice';", result: "100" },
      ],
    };
  if (anomaly === "non-repeatable-read")
    return {
      happened: allowed,
      steps: [
        { who: "B", sql: "BEGIN;" },
        { who: "B", sql: "SELECT balance FROM accounts WHERE owner = 'Alice';", result: "100" },
        { who: "A", sql: "UPDATE accounts SET balance = 70 WHERE owner = 'Alice'; COMMIT;" },
        { who: "B", sql: "SELECT balance FROM accounts WHERE owner = 'Alice';", result: allowed ? "70   ← changed inside one transaction" : "100" },
        { who: "B", sql: "COMMIT;" },
      ],
    };
  return {
    happened: allowed,
    steps: [
      { who: "B", sql: "BEGIN;" },
      { who: "B", sql: "SELECT COUNT(*) FROM accounts WHERE balance > 40;", result: "2" },
      { who: "A", sql: "INSERT INTO accounts VALUES (3, 'Laura', 90); COMMIT;" },
      { who: "B", sql: "SELECT COUNT(*) FROM accounts WHERE balance > 40;", result: allowed ? "3   ← a phantom row appeared" : "2" },
      { who: "B", sql: "COMMIT;" },
    ],
  };
}

// ------------------------------------------------------------------ B-tree (for index visualisation)
export interface BNode {
  keys: number[];
  kids: BNode[];
}
/** Builds a B-tree of the given order (max children) by repeated insertion. */
export function buildBTree(values: number[], order = 4): BNode {
  let root: BNode = { keys: [], kids: [] };
  const maxKeys = order - 1;
  const insert = (node: BNode, k: number): { up: number; right: BNode } | null => {
    let i = node.keys.findIndex((x) => k < x);
    if (i < 0) i = node.keys.length;
    if (node.keys[i - 1] === k) return null;
    if (!node.kids.length) node.keys.splice(i, 0, k);
    else {
      const split = insert(node.kids[i], k);
      if (split) {
        node.keys.splice(i, 0, split.up);
        node.kids.splice(i + 1, 0, split.right);
      }
    }
    if (node.keys.length <= maxKeys) return null;
    const mid = Math.floor(node.keys.length / 2);
    const right: BNode = { keys: node.keys.slice(mid + 1), kids: node.kids.slice(mid + 1) };
    const up = node.keys[mid];
    node.keys = node.keys.slice(0, mid);
    node.kids = node.kids.slice(0, mid + 1);
    return { up, right };
  };
  for (const v of values) {
    const s = insert(root, v);
    if (s) root = { keys: [s.up], kids: [root, s.right] };
  }
  return root;
}
/** The nodes visited when searching for k (root → leaf). */
export function bTreePath(root: BNode, k: number): { node: BNode; found: boolean }[] {
  const path: { node: BNode; found: boolean }[] = [];
  let n: BNode | undefined = root;
  while (n) {
    const found = n.keys.includes(k);
    path.push({ node: n, found });
    if (found || !n.kids.length) break;
    let i = n.keys.findIndex((x) => k < x);
    if (i < 0) i = n.keys.length;
    n = n.kids[i];
  }
  return path;
}
