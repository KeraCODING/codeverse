import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { CodeEditor } from "../../ui/editor/CodeEditor";
import { execSql, exportDb, importDb, planTree, resetDb, usesIndex, type ExecResult, type PlanNode } from "./session";
import { ResultTable } from "./ResultTable";
import { DIALECT_NOTES } from "./schema";

const EXAMPLES = [
  "SELECT u.name, COUNT(o.id) AS orders\nFROM users u LEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id\nORDER BY orders DESC;",
  "SELECT p.title, SUM(oi.qty) AS sold, SUM(oi.qty * p.price) AS revenue\nFROM order_items oi JOIN products p ON p.id = oi.product_id\nGROUP BY p.id ORDER BY revenue DESC;",
  "SELECT kind, COUNT(*) AS n, AVG(amount) AS avg_amount\nFROM events GROUP BY kind;",
  "INSERT INTO users (name, email, city, age) VALUES ('Kamal', 'kamal@mail.az', 'Sumgait', 29);\nSELECT * FROM users;",
];

export function PlanView({ plan }: { plan: PlanNode[] }) {
  const render = (n: PlanNode) => (
    <li key={n.id}>
      <span className={`lab-pill ${/^SCAN/.test(n.detail) && !/USING/.test(n.detail) ? "bad" : /USING/.test(n.detail) ? "ok" : ""}`}>{n.detail}</span>
      {n.children.length > 0 && <ul>{n.children.map(render)}</ul>}
    </li>
  );
  return <ul className="db-plan">{plan.map(render)}</ul>;
}

export function QueryTab() {
  const { t } = useI18n();
  const [sql, setSql] = useState(EXAMPLES[0]);
  const [res, setRes] = useState<ExecResult | null>(null);
  const [plan, setPlan] = useState<PlanNode[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useLocalState<string[]>("cv.dbstudio.history", []);

  const run = async () => {
    setBusy(true);
    setPlan(null);
    const r = await execSql(sql);
    setRes(r);
    setBusy(false);
    if (r.ok) setHistory((h) => [sql, ...h.filter((x) => x !== sql)].slice(0, 20));
  };
  const explain = async () => {
    const first = sql.split(";").map((s) => s.trim()).find(Boolean) ?? "";
    const r = await execSql(`EXPLAIN QUERY PLAN ${first}`);
    setPlan(r.ok && r.results[0] ? planTree(r.results[0].values) : []);
    if (!r.ok) setRes(r);
  };
  const download = async () => {
    const bytes = await exportDb();
    if (!bytes) return;
    const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/vnd.sqlite3" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "database.sqlite";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const upload = async (file: File | undefined) => {
    if (!file || file.size > 20_000_000) return;
    const r = await importDb(new Uint8Array(await file.arrayBuffer()));
    setRes(r.ok ? { ok: true, results: [], changes: 0, ms: 0, truncated: false } : { ok: false, results: [], changes: 0, ms: 0, truncated: false, error: r.error });
  };

  return (
    <div className="lab-grid">
      <div>
        <CodeEditor value={sql} onChange={setSql} lang="sql" label="SQL" minLines={7} onRun={run} />
        <div className="lab-toolbar">
          <button type="button" className="btn primary" onClick={run} disabled={busy} title="Ctrl+Enter">
            ▶ {t("lab.run")}
          </button>
          <button type="button" className="btn" onClick={explain}>
            {t("dbstudio.explain")}
          </button>
          <button type="button" className="btn" onClick={() => resetDb().then(() => setRes(null))}>
            ↺ {t("dbstudio.resetDb")}
          </button>
          <button type="button" className="btn" onClick={download}>
            ⬇ {t("lab.export")} .sqlite
          </button>
          <label className="btn">
            ⬆ {t("lab.import")}
            <input type="file" accept=".sqlite,.db,.sqlite3" hidden onChange={(e) => upload(e.target.files?.[0])} />
          </label>
        </div>
        {res && !res.ok && (
          <p className="lab-feedback bad lab-mono" role="alert">
            {res.error}
          </p>
        )}
        {res?.ok && (
          <p className="small muted">
            {t("dbstudio.stats", { ms: res.ms.toFixed(1), changes: res.changes })}
            {res.truncated && ` · ${t("dbstudio.truncated")}`}
          </p>
        )}
        {res?.results.map((r, i) => <ResultTable key={i} r={r} />)}
        {plan && (
          <div className="card mt">
            <h3 className="lab-section-title">{t("dbstudio.plan")}</h3>
            <PlanView plan={plan} />
            <p className="small">{usesIndex(plan) ? t("dbstudio.usesIndex") : t("dbstudio.noIndex")}</p>
          </div>
        )}
      </div>
      <div>
        <div className="card">
          <h3 className="lab-section-title">{t("dbstudio.examples")}</h3>
          <ul className="lab-list">
            {EXAMPLES.map((e, i) => (
              <li key={i}>
                <button type="button" className="lab-list-btn lab-mono small" onClick={() => setSql(e)}>
                  {e.split("\n")[0]}
                </button>
              </li>
            ))}
          </ul>
          <h3 className="lab-section-title">{t("dbstudio.tables")}</h3>
          <p className="small lab-mono">users · products · orders · order_items · accounts · events (5 000)</p>
          <h3 className="lab-section-title">{t("dbstudio.history")}</h3>
          {history.length ? (
            <ul className="lab-list">
              {history.slice(0, 8).map((h, i) => (
                <li key={i}>
                  <button type="button" className="lab-list-btn lab-mono small" onClick={() => setSql(h)}>
                    {h.replace(/\s+/g, " ").slice(0, 70)}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="small muted">{t("lab.empty")}</p>
          )}
        </div>
        <div className="card mt">
          <h3 className="lab-section-title">{t("dbstudio.dialects")}</h3>
          <p className="small muted">{t("dbstudio.dialectsNote")}</p>
          <div className="lab-scroll">
            <table className="lab-table small">
              <thead>
                <tr>
                  <th />
                  <th>SQLite</th>
                  <th>PostgreSQL</th>
                  <th>MySQL</th>
                  <th>SQL Server</th>
                </tr>
              </thead>
              <tbody>
                {DIALECT_NOTES.map((d) => (
                  <tr key={d.topic}>
                    <th>{d.topic}</th>
                    <td className="lab-mono">{d.sqlite}</td>
                    <td className="lab-mono">{d.postgresql}</td>
                    <td className="lab-mono">{d.mysql}</td>
                    <td className="lab-mono">{d.sqlserver}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
