import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { useContent } from "../../content/useContent";
import { l } from "../../content/l";
import { Rich } from "../../ui/CodeBlock";
import { execSql, planTree, usesIndex, type PlanNode } from "./session";
import { PlanView } from "./QueryTab";
import { bTreePath, buildBTree, type BNode } from "./nosql";

const TASKS = [
  {
    id: "idx-user",
    query: "SELECT * FROM events WHERE user_id = 42;",
    goal: l("events cədvəlində user_id üzrə axtarış bütün 5 000 sətri gəzir. Elə indeks yaradın ki, sorğu indeksdən istifadə etsin.", "Looking up events by user_id scans all 5,000 rows. Create an index so the query uses it."),
    hint: "CREATE INDEX idx_events_user ON events(user_id);",
  },
  {
    id: "idx-composite",
    query: "SELECT COUNT(*) FROM events WHERE kind = 'buy' AND amount > 150;",
    goal: l("Bu sorğu iki şərtlə süzür. İki sütunlu (kompozit) indeks yaradın.", "This query filters on two columns. Create a composite (two-column) index."),
    hint: "CREATE INDEX idx_events_kind_amount ON events(kind, amount);",
  },
  {
    id: "idx-covering",
    query: "SELECT user_id, amount FROM events WHERE kind = 'cart';",
    goal: l("Elə indeks yaradın ki, SQLite cədvələ heç baxmadan cavabı yalnız indeksdən oxusun (COVERING INDEX).", "Create an index that lets SQLite answer from the index alone, without touching the table (COVERING INDEX)."),
    hint: "CREATE INDEX idx_events_cover ON events(kind, user_id, amount);",
  },
];

export function IndexesTab() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [solved, setSolved] = useLocalState<string[]>("cv.dbstudio.idx", []);
  const [ddlText, setDdl] = useState(TASKS[0].hint.replace(/ON .*$/, "ON events(…);"));
  const [state, setState] = useState<Record<string, { plan: PlanNode[]; ms: number; ok: boolean }>>({});
  const [msg, setMsg] = useState("");
  const [indexes, setIndexes] = useState<string[]>([]);

  const refresh = async () => {
    const r = await execSql("SELECT name || '  →  ' || tbl_name || ' (' || IFNULL(sql, 'automatic') || ')' FROM sqlite_master WHERE type = 'index' ORDER BY name;");
    setIndexes(r.results[0]?.values.map((v) => String(v[0])) ?? []);
  };
  const measure = async (id: string, q: string) => {
    const p = await execSql(`EXPLAIN QUERY PLAN ${q}`);
    const plan = p.ok ? planTree(p.results[0]?.values ?? []) : [];
    let ms = 0;
    for (let i = 0; i < 20; i++) ms += (await execSql(q)).ms;
    const task = TASKS.find((x) => x.id === id)!;
    const ok = id === "idx-covering" ? plan.some((n) => /COVERING INDEX/.test(n.detail)) : usesIndex(plan);
    setState((s) => ({ ...s, [id]: { plan, ms: ms / 20, ok } }));
    if (ok && !solved.includes(task.id)) setSolved((s) => [...s, task.id]);
  };
  const createIndex = async () => {
    if (!/^\s*(CREATE\s+(UNIQUE\s+)?INDEX|DROP\s+INDEX)\b/i.test(ddlText)) return setMsg(t("dbstudio.onlyIndex"));
    const r = await execSql(ddlText);
    setMsg(r.ok ? t("dbstudio.indexOk") : r.error ?? "");
    refresh();
  };

  return (
    <div className="lab-grid">
      <div>
        <div className="card">
          <h3 className="lab-section-title">{t("dbstudio.createIndex")}</h3>
          <textarea className="lab-textarea" rows={2} value={ddlText} onChange={(e) => setDdl(e.target.value)} spellCheck={false} />
          <div className="row wrap">
            <button type="button" className="btn primary" onClick={createIndex}>
              ▶ {t("lab.run")}
            </button>
            <button type="button" className="btn" onClick={refresh}>
              {t("dbstudio.listIndexes")}
            </button>
          </div>
          {msg && <p className="small mt">{msg}</p>}
          {indexes.length > 0 && (
            <ul className="small lab-mono">
              {indexes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
        </div>
        {TASKS.map((task, i) => {
          const s = state[task.id];
          return (
            <div key={task.id} className="card mt">
              <h3>
                {i + 1}. {solved.includes(task.id) && <span className="lab-pill ok">✓ {t("lab.solved")}</span>}
              </h3>
              <p>
                <Rich text={tx(task.goal)} />
              </p>
              <pre className="lab-mono db-ddl">{task.query}</pre>
              <button type="button" className="btn" onClick={() => measure(task.id, task.query)}>
                {t("dbstudio.measure")}
              </button>
              {s && (
                <>
                  <PlanView plan={s.plan} />
                  <p className={`lab-feedback ${s.ok ? "ok" : "bad"}`}>{s.ok ? t("dbstudio.taskOk", { ms: s.ms.toFixed(2) }) : t("dbstudio.taskNo", { ms: s.ms.toFixed(2) })}</p>
                </>
              )}
              <details className="small">
                <summary>{t("breakcode.hints")}</summary>
                <code>{task.hint}</code>
              </details>
            </div>
          );
        })}
      </div>
      <BTreeDemo />
    </div>
  );
}

function BTreeDemo() {
  const { t } = useI18n();
  const [vals, setVals] = useState("50 20 80 10 30 60 90 25 35 70 5 15 85 95 40");
  const [find, setFind] = useState("35");
  const nums = vals.split(/[\s,]+/).map(Number).filter((n) => Number.isInteger(n)).slice(0, 40);
  const tree = useMemo(() => buildBTree(nums, 4), [vals]); // eslint-disable-line react-hooks/exhaustive-deps
  const path = bTreePath(tree, Number(find));
  const onPath = new Set(path.map((p) => p.node));
  const levels: BNode[][] = [];
  const walk = (n: BNode, d: number) => {
    (levels[d] ??= []).push(n);
    n.kids.forEach((k) => walk(k, d + 1));
  };
  walk(tree, 0);
  return (
    <div className="card">
      <h3 className="lab-section-title">{t("dbstudio.btree")}</h3>
      <p className="small muted">{t("dbstudio.btreeHelp")}</p>
      <div className="lab-toolbar">
        <input className="lab-input" value={vals} onChange={(e) => setVals(e.target.value)} style={{ flex: 1 }} aria-label={t("algoviz.values")} />
        <label className="small">
          {t("lab.search")} <input className="lab-input" value={find} onChange={(e) => setFind(e.target.value)} size={4} />
        </label>
      </div>
      <div className="db-btree">
        {levels.map((row, d) => (
          <div key={d} className="db-btree-row">
            {row.map((n, i) => (
              <span key={i} className={`db-bnode${onPath.has(n) ? " on" : ""}${path.at(-1)?.node === n && path.at(-1)?.found ? " hit" : ""}`}>
                {n.keys.map((k) => (
                  <b key={k} className={k === Number(find) ? "hit" : undefined}>
                    {k}
                  </b>
                ))}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p className="small">{t("dbstudio.btreePath", { steps: path.length, total: nums.length, found: path.at(-1)?.found ? "✓" : "✕" })}</p>
    </div>
  );
}
