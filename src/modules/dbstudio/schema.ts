// Schema designer model: tables, columns, keys and relationships, plus DDL generation for
// four SQL dialects. SQLite is the one we can execute; the others are generated for learning.

export type Dialect = "sqlite" | "postgresql" | "mysql" | "sqlserver";
export type ColType = "INTEGER" | "TEXT" | "REAL" | "BOOLEAN" | "DATE" | "DECIMAL";

export interface Column {
  name: string;
  type: ColType;
  pk?: boolean;
  notNull?: boolean;
  unique?: boolean;
  ref?: { table: string; column: string };
}
export interface Table {
  name: string;
  columns: Column[];
  x: number;
  y: number;
}
export interface Schema {
  tables: Table[];
}

export type RelKind = "1-1" | "1-N" | "N-N";
export interface Relationship {
  from: string; // child table (holds the FK)
  to: string;
  column: string;
  kind: RelKind;
}

const IDENT = /^[A-Za-z_][A-Za-z0-9_]{0,40}$/;
export const validIdent = (s: string) => IDENT.test(s);

/** Relationship list derived from foreign keys. A junction table (two FKs forming the PK) is N-N. */
export function relationships(s: Schema): Relationship[] {
  const out: Relationship[] = [];
  for (const t of s.tables) {
    const fks = t.columns.filter((c) => c.ref);
    const pk = t.columns.filter((c) => c.pk);
    const junction = fks.length === 2 && pk.length === 2 && fks.every((c) => c.pk);
    for (const c of fks) {
      const kind: RelKind = junction ? "N-N" : c.unique || (c.pk && pk.length === 1) ? "1-1" : "1-N";
      out.push({ from: t.name, to: c.ref!.table, column: c.name, kind });
    }
  }
  return out;
}

const TYPE_MAP: Record<Dialect, Record<ColType, string>> = {
  sqlite: { INTEGER: "INTEGER", TEXT: "TEXT", REAL: "REAL", BOOLEAN: "INTEGER", DATE: "TEXT", DECIMAL: "NUMERIC" },
  postgresql: { INTEGER: "INTEGER", TEXT: "TEXT", REAL: "DOUBLE PRECISION", BOOLEAN: "BOOLEAN", DATE: "DATE", DECIMAL: "NUMERIC(12, 2)" },
  mysql: { INTEGER: "INT", TEXT: "VARCHAR(255)", REAL: "DOUBLE", BOOLEAN: "BOOLEAN", DATE: "DATE", DECIMAL: "DECIMAL(12, 2)" },
  sqlserver: { INTEGER: "INT", TEXT: "NVARCHAR(255)", REAL: "FLOAT", BOOLEAN: "BIT", DATE: "DATE", DECIMAL: "DECIMAL(12, 2)" },
};

const q = (d: Dialect, name: string) => (d === "mysql" ? `\`${name}\`` : d === "sqlserver" ? `[${name}]` : `"${name}"`);

/** Orders tables so referenced tables are created first (cycles fall back to the given order). */
export function creationOrder(s: Schema): Table[] {
  const done: Table[] = [];
  const left = [...s.tables];
  while (left.length) {
    const i = left.findIndex((t) => t.columns.every((c) => !c.ref || c.ref.table === t.name || done.some((d) => d.name === c.ref!.table) || !s.tables.some((x) => x.name === c.ref!.table)));
    done.push(left.splice(i < 0 ? 0 : i, 1)[0]);
  }
  return done;
}

export function ddl(s: Schema, d: Dialect): string {
  const out: string[] = [];
  for (const t of creationOrder(s)) {
    const pk = t.columns.filter((c) => c.pk);
    const lines: string[] = [];
    for (const c of t.columns) {
      let line = `  ${q(d, c.name)} ${TYPE_MAP[d][c.type]}`;
      const singleIntPk = pk.length === 1 && c.pk && c.type === "INTEGER";
      if (singleIntPk) {
        if (d === "sqlite") line += " PRIMARY KEY";
        else if (d === "postgresql") line = `  ${q(d, c.name)} INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY`;
        else if (d === "mysql") line += " AUTO_INCREMENT PRIMARY KEY";
        else line += " IDENTITY(1,1) PRIMARY KEY";
      } else if (pk.length === 1 && c.pk) line += " PRIMARY KEY";
      if (c.notNull && !c.pk) line += " NOT NULL";
      if (c.unique && !c.pk) line += " UNIQUE";
      lines.push(line);
    }
    if (pk.length > 1) lines.push(`  PRIMARY KEY (${pk.map((c) => q(d, c.name)).join(", ")})`);
    for (const c of t.columns.filter((x) => x.ref)) lines.push(`  FOREIGN KEY (${q(d, c.name)}) REFERENCES ${q(d, c.ref!.table)} (${q(d, c.ref!.column)})`);
    out.push(`CREATE TABLE ${q(d, t.name)} (\n${lines.join(",\n")}\n);`);
  }
  return out.join("\n\n");
}

/** Reads the live SQLite schema (from sqlite_master + PRAGMAs, via the given query function). */
export async function introspect(query: (sql: string) => Promise<unknown[][][]>): Promise<Schema> {
  const [tables] = await query("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;");
  const out: Schema = { tables: [] };
  let i = 0;
  for (const [name] of tables ?? []) {
    const tn = String(name);
    const [info, fks] = await query(`PRAGMA table_info(${JSON.stringify(tn)}); SELECT 1 WHERE 0; PRAGMA foreign_key_list(${JSON.stringify(tn)});`).then((r) => [r[0] ?? [], r[1] ?? []]);
    const [uniq] = await query(`SELECT il.name FROM pragma_index_list(${JSON.stringify(tn)}) il WHERE il."unique" = 1 AND il.origin = 'u';`);
    const uniqueCols = new Set<string>();
    for (const [idx] of uniq ?? []) {
      const [cols] = await query(`SELECT name FROM pragma_index_info(${JSON.stringify(String(idx))});`);
      if ((cols ?? []).length === 1) uniqueCols.add(String(cols![0][0]));
    }
    const columns: Column[] = (info as unknown[][]).map((r) => {
      const t = String(r[2]).toUpperCase();
      const type: ColType = t.includes("INT") ? "INTEGER" : t.includes("REAL") || t.includes("FLOA") || t.includes("DOUB") ? "REAL" : t.includes("NUM") || t.includes("DEC") ? "DECIMAL" : t.includes("BOOL") ? "BOOLEAN" : t.includes("DATE") ? "DATE" : "TEXT";
      return { name: String(r[1]), type, notNull: Number(r[3]) === 1, pk: Number(r[5]) > 0, unique: uniqueCols.has(String(r[1])) };
    });
    for (const fk of fks as unknown[][]) {
      const col = columns.find((c) => c.name === String(fk[3]));
      if (col) col.ref = { table: String(fk[2]), column: String(fk[4] ?? "id") };
    }
    out.tables.push({ name: tn, columns, x: 40 + (i % 3) * 300, y: 40 + Math.floor(i / 3) * 230 });
    i++;
  }
  return out;
}

export const DIALECT_NOTES: { topic: string; sqlite: string; postgresql: string; mysql: string; sqlserver: string }[] = [
  { topic: "First N rows", sqlite: "LIMIT 10", postgresql: "LIMIT 10", mysql: "LIMIT 10", sqlserver: "SELECT TOP 10 … / OFFSET … FETCH" },
  { topic: "Auto-increment id", sqlite: "INTEGER PRIMARY KEY", postgresql: "GENERATED ALWAYS AS IDENTITY (or SERIAL)", mysql: "AUTO_INCREMENT", sqlserver: "IDENTITY(1,1)" },
  { topic: "String concat", sqlite: "a || b", postgresql: "a || b", mysql: "CONCAT(a, b)", sqlserver: "a + b / CONCAT(a, b)" },
  { topic: "Current time", sqlite: "datetime('now')", postgresql: "now()", mysql: "NOW()", sqlserver: "GETDATE()" },
  { topic: "Boolean", sqlite: "0 / 1 (INTEGER)", postgresql: "BOOLEAN true/false", mysql: "BOOLEAN = TINYINT(1)", sqlserver: "BIT" },
  { topic: "Upsert", sqlite: "INSERT … ON CONFLICT DO UPDATE", postgresql: "INSERT … ON CONFLICT DO UPDATE", mysql: "INSERT … ON DUPLICATE KEY UPDATE", sqlserver: "MERGE" },
  { topic: "Identifier quotes", sqlite: "\"name\"", postgresql: "\"name\"", mysql: "`name`", sqlserver: "[name]" },
  { topic: "Case-insensitive match", sqlite: "LIKE (ASCII only)", postgresql: "ILIKE", mysql: "LIKE (collation)", sqlserver: "LIKE (collation)" },
];
