import { useRef, useState, type PointerEvent } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { execSql, resetDb } from "./session";
import { ddl, introspect, relationships, validIdent, type ColType, type Column, type Dialect, type RelKind, type Schema, type Table } from "./schema";

const TYPES: ColType[] = ["INTEGER", "TEXT", "REAL", "DECIMAL", "BOOLEAN", "DATE"];
const TW = 220;
const ROW = 22;

const STARTER: Schema = {
  tables: [
    { name: "authors", x: 40, y: 40, columns: [{ name: "id", type: "INTEGER", pk: true }, { name: "name", type: "TEXT", notNull: true }] },
    { name: "books", x: 340, y: 40, columns: [{ name: "id", type: "INTEGER", pk: true }, { name: "title", type: "TEXT", notNull: true }, { name: "author_id", type: "INTEGER", notNull: true, ref: { table: "authors", column: "id" } }] },
  ],
};

export function Designer() {
  const { t } = useI18n();
  const [schema, setSchema] = useLocalState<Schema>("cv.dbstudio.schema", STARTER);
  const [sel, setSel] = useState<string | null>(schema.tables[0]?.name ?? null);
  const [dialect, setDialect] = useState<Dialect>("sqlite");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rel, setRel] = useState<{ from: string; to: string; kind: RelKind }>({ from: "", to: "", kind: "1-N" });
  const drag = useRef<{ name: string; dx: number; dy: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const table = schema.tables.find((x) => x.name === sel);
  const rels = relationships(schema);
  const H = Math.max(420, ...schema.tables.map((x) => x.y + 40 + x.columns.length * ROW + 30));
  const W = Math.max(600, ...schema.tables.map((x) => x.x + TW + 40));

  const update = (fn: (s: Schema) => Schema) => setSchema((s) => fn(structuredClone(s)));
  const patchTable = (name: string, fn: (tb: Table) => void) =>
    update((s) => {
      const tb = s.tables.find((x) => x.name === name);
      if (tb) fn(tb);
      return s;
    });

  const toWorld = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const onDown = (e: PointerEvent, tb: Table) => {
    const p = toWorld(e);
    drag.current = { name: tb.name, dx: p.x - tb.x, dy: p.y - tb.y };
    setSel(tb.name);
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = toWorld(e);
    patchTable(d.name, (tb) => {
      tb.x = Math.max(0, Math.round(p.x - d.dx));
      tb.y = Math.max(0, Math.round(p.y - d.dy));
    });
  };

  const addTable = () => {
    let i = 1;
    while (schema.tables.some((x) => x.name === `table_${i}`)) i++;
    const name = `table_${i}`;
    update((s) => ({ tables: [...s.tables, { name, x: 40 + (s.tables.length % 3) * 300, y: 60 + Math.floor(s.tables.length / 3) * 220, columns: [{ name: "id", type: "INTEGER", pk: true }] }] }));
    setSel(name);
  };
  const addRelationship = () => {
    const { from, to, kind } = rel;
    if (!from || !to || from === to) return setMsg({ ok: false, text: t("dbstudio.relPick") });
    const target = schema.tables.find((x) => x.name === to)!;
    const pk = target.columns.find((c) => c.pk)?.name ?? "id";
    if (kind === "N-N") {
      const jn = `${from}_${to}`;
      if (schema.tables.some((x) => x.name === jn)) return setMsg({ ok: false, text: t("dbstudio.exists", { name: jn }) });
      const src = schema.tables.find((x) => x.name === from)!;
      const spk = src.columns.find((c) => c.pk)?.name ?? "id";
      update((s) => ({
        tables: [
          ...s.tables,
          {
            name: jn,
            x: (src.x + target.x) / 2,
            y: Math.max(src.y, target.y) + 200,
            columns: [
              { name: `${from}_id`, type: "INTEGER", pk: true, ref: { table: from, column: spk } },
              { name: `${to}_id`, type: "INTEGER", pk: true, ref: { table: to, column: pk } },
            ],
          },
        ],
      }));
      setMsg({ ok: true, text: t("dbstudio.junction", { name: jn }) });
      return;
    }
    patchTable(from, (tb) => {
      const col = `${to.replace(/s$/, "")}_id`;
      if (tb.columns.some((c) => c.name === col)) return;
      tb.columns.push({ name: col, type: "INTEGER", notNull: true, unique: kind === "1-1", ref: { table: to, column: pk } });
    });
    setMsg({ ok: true, text: t("dbstudio.relAdded") });
  };
  const apply = async () => {
    for (const tb of schema.tables) {
      if (!validIdent(tb.name) || tb.columns.some((c) => !validIdent(c.name))) return setMsg({ ok: false, text: t("dbstudio.badName") });
      if (new Set(tb.columns.map((c) => c.name)).size !== tb.columns.length) return setMsg({ ok: false, text: t("dbstudio.dupColumn", { table: tb.name }) });
    }
    await resetDb("");
    const r = await execSql(`PRAGMA foreign_keys = ON;\n${ddl(schema, "sqlite")}`);
    setMsg(r.ok ? { ok: true, text: t("dbstudio.applied", { n: schema.tables.length }) } : { ok: false, text: r.error ?? "" });
  };
  const load = async () => {
    const s = await introspect(async (q) => (await execSql(q)).results.map((r) => r.values));
    setSchema(s);
    setSel(s.tables[0]?.name ?? null);
    setMsg({ ok: true, text: t("dbstudio.loaded", { n: s.tables.length }) });
  };

  const colY = (tb: Table, col: string) => tb.y + 34 + Math.max(0, tb.columns.findIndex((c) => c.name === col)) * ROW + ROW / 2;

  return (
    <div>
      <div className="lab-toolbar">
        <button type="button" className="btn primary" onClick={addTable}>
          + {t("dbstudio.addTable")}
        </button>
        <span className="small muted">{t("dbstudio.relationship")}:</span>
        <select className="lab-select" value={rel.from} onChange={(e) => setRel({ ...rel, from: e.target.value })} aria-label={t("dbstudio.relFrom")}>
          <option value="">—</option>
          {schema.tables.map((x) => (
            <option key={x.name}>{x.name}</option>
          ))}
        </select>
        <select className="lab-select" value={rel.kind} onChange={(e) => setRel({ ...rel, kind: e.target.value as RelKind })} aria-label={t("dbstudio.relKind")}>
          <option value="1-1">1 — 1</option>
          <option value="1-N">N — 1 ({t("dbstudio.manyToOne")})</option>
          <option value="N-N">N — N</option>
        </select>
        <select className="lab-select" value={rel.to} onChange={(e) => setRel({ ...rel, to: e.target.value })} aria-label={t("dbstudio.relTo")}>
          <option value="">—</option>
          {schema.tables.map((x) => (
            <option key={x.name}>{x.name}</option>
          ))}
        </select>
        <button type="button" className="btn" onClick={addRelationship}>
          {t("lab.add")}
        </button>
        <span className="av-grow" />
        <button type="button" className="btn" onClick={load}>
          {t("dbstudio.fromDb")}
        </button>
        <button type="button" className="btn primary" onClick={apply}>
          {t("dbstudio.apply")}
        </button>
      </div>
      {msg && <p className={`lab-feedback ${msg.ok ? "ok" : "bad"}`}>{msg.text}</p>}
      <div className="lab-grid">
        <div className="db-erd-wrap">
          <svg ref={svg} className="db-erd" viewBox={`0 0 ${W} ${H}`} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} role="img" aria-label={t("dbstudio.erd")}>
            {rels.map((r, i) => {
              const a = schema.tables.find((x) => x.name === r.from)!, b = schema.tables.find((x) => x.name === r.to);
              if (!b) return null;
              const ax = a.x + (a.x < b.x ? TW : 0), ay = colY(a, r.column);
              const bx = b.x + (a.x < b.x ? 0 : TW), by = b.y + 34 + ROW / 2;
              const mx = (ax + bx) / 2;
              return (
                <g key={i}>
                  <path d={`M${ax},${ay} C${mx},${ay} ${mx},${by} ${bx},${by}`} className="db-rel" />
                  <text x={mx} y={(ay + by) / 2 - 5} className="db-rel-label" textAnchor="middle">
                    {r.kind === "1-N" ? "N : 1" : r.kind === "1-1" ? "1 : 1" : "N : N"}
                  </text>
                </g>
              );
            })}
            {schema.tables.map((tb) => (
              <g key={tb.name} className={`db-table${sel === tb.name ? " sel" : ""}`} onPointerDown={(e) => onDown(e, tb)} data-node>
                <rect x={tb.x} y={tb.y} width={TW} height={34 + tb.columns.length * ROW + 6} rx={8} />
                <rect x={tb.x} y={tb.y} width={TW} height={28} rx={8} className="db-table-head" />
                <text x={tb.x + 10} y={tb.y + 19} className="db-table-name">
                  {tb.name}
                </text>
                {tb.columns.map((c, i) => (
                  <text key={c.name} x={tb.x + 10} y={tb.y + 34 + i * ROW + 15} className="db-col">
                    {c.pk ? "🔑 " : c.ref ? "🔗 " : "   "}
                    {c.name}
                    <tspan className="db-col-type"> {c.type.toLowerCase()}{c.notNull ? " !" : ""}{c.unique ? " U" : ""}</tspan>
                  </text>
                ))}
              </g>
            ))}
          </svg>
          <p className="small muted">{t("dbstudio.erdHelp")}</p>
        </div>
        <div className="card">
          {table ? (
            <TableEditor
              key={table.name}
              table={table}
              tables={schema.tables}
              onRename={(name) => {
                if (!validIdent(name) || schema.tables.some((x) => x.name === name)) return;
                update((s) => {
                  for (const tb of s.tables) for (const c of tb.columns) if (c.ref?.table === table.name) c.ref.table = name;
                  s.tables.find((x) => x.name === table.name)!.name = name;
                  return s;
                });
                setSel(name);
              }}
              onChange={(cols) => patchTable(table.name, (tb) => (tb.columns = cols))}
              onDelete={() => {
                update((s) => ({ tables: s.tables.filter((x) => x.name !== table.name).map((x) => ({ ...x, columns: x.columns.map((c) => (c.ref?.table === table.name ? { ...c, ref: undefined } : c)) })) }));
                setSel(null);
              }}
            />
          ) : (
            <p className="small muted">{t("dbstudio.pickTable")}</p>
          )}
        </div>
      </div>
      <div className="card mt">
        <div className="lab-toolbar">
          <h3 className="lab-section-title">DDL</h3>
          {(["sqlite", "postgresql", "mysql", "sqlserver"] as Dialect[]).map((d) => (
            <button key={d} type="button" className={`btn${dialect === d ? " primary" : ""}`} onClick={() => setDialect(d)}>
              {d === "sqlite" ? "SQLite" : d === "postgresql" ? "PostgreSQL" : d === "mysql" ? "MySQL" : "SQL Server"}
            </button>
          ))}
        </div>
        <pre className="lab-mono db-ddl">{ddl(schema, dialect)}</pre>
      </div>
    </div>
  );
}

function TableEditor({ table, tables, onRename, onChange, onDelete }: { table: Table; tables: Table[]; onRename: (n: string) => void; onChange: (c: Column[]) => void; onDelete: () => void }) {
  const { t } = useI18n();
  const [name, setName] = useState(table.name);
  const cols = table.columns;
  const set = (i: number, patch: Partial<Column>) => onChange(cols.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div>
      <label className="small">
        {t("dbstudio.tableName")}{" "}
        <input className="lab-input" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => onRename(name)} aria-invalid={!validIdent(name)} />
      </label>
      <table className="lab-table mt small">
        <thead>
          <tr>
            <th>{t("lab.name")}</th>
            <th>{t("dbstudio.type")}</th>
            <th title="Primary key">PK</th>
            <th title="NOT NULL">NN</th>
            <th title="UNIQUE">U</th>
            <th>FK →</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {cols.map((c, i) => (
            <tr key={i}>
              <td>
                <input className="lab-input" value={c.name} onChange={(e) => set(i, { name: e.target.value.replace(/\s/g, "_") })} size={10} aria-invalid={!validIdent(c.name)} />
              </td>
              <td>
                <select className="lab-select" value={c.type} onChange={(e) => set(i, { type: e.target.value as ColType })}>
                  {TYPES.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </td>
              <td>
                <input type="checkbox" checked={!!c.pk} onChange={(e) => set(i, { pk: e.target.checked })} />
              </td>
              <td>
                <input type="checkbox" checked={!!c.notNull} onChange={(e) => set(i, { notNull: e.target.checked })} />
              </td>
              <td>
                <input type="checkbox" checked={!!c.unique} onChange={(e) => set(i, { unique: e.target.checked })} />
              </td>
              <td>
                <select className="lab-select" value={c.ref ? `${c.ref.table}.${c.ref.column}` : ""} onChange={(e) => set(i, { ref: e.target.value ? { table: e.target.value.split(".")[0], column: e.target.value.split(".")[1] } : undefined })}>
                  <option value="">—</option>
                  {tables
                    .filter((x) => x.name !== table.name)
                    .flatMap((x) => x.columns.filter((cc) => cc.pk || cc.unique).map((cc) => `${x.name}.${cc.name}`))
                    .map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                </select>
              </td>
              <td>
                <button type="button" className="icon-btn" onClick={() => onChange(cols.filter((_, j) => j !== i))} aria-label={t("lab.delete")}>
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="row wrap mt">
        <button type="button" className="btn" onClick={() => onChange([...cols, { name: `col_${cols.length + 1}`, type: "TEXT" }])}>
          + {t("dbstudio.addColumn")}
        </button>
        <button type="button" className="btn" onClick={onDelete}>
          {t("lab.delete")}
        </button>
      </div>
    </div>
  );
}
