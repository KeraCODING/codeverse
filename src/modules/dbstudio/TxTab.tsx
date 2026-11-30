import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { execSql } from "./session";
import { ResultTable } from "./ResultTable";
import { ALLOWS, txScenario, type Anomaly, type Isolation } from "./nosql";
import type { QueryResult } from "./session";

const LEVELS: Isolation[] = ["read-uncommitted", "read-committed", "repeatable-read", "serializable"];
const ANOMALIES: Anomaly[] = ["dirty-read", "non-repeatable-read", "phantom"];

export function TxTab() {
  const { t } = useI18n();
  const [level, setLevel] = useState<Isolation>("read-committed");
  const [anomaly, setAnomaly] = useState<Anomaly>("dirty-read");
  const [step, setStep] = useState(0);
  const sc = txScenario(anomaly, level);
  const [log, setLog] = useState<{ sql: string; ok: boolean; text?: string }[]>([]);
  const [accounts, setAccounts] = useState<QueryResult | null>(null);

  const show = async () => setAccounts((await execSql("SELECT * FROM accounts ORDER BY id;")).results[0] ?? null);
  const transfer = async (fail: boolean) => {
    const steps = ["BEGIN;", "UPDATE accounts SET balance = balance - 30 WHERE id = 1;", fail ? "UPDATE accounts SET balance = balance - 999 WHERE id = 2;" : "UPDATE accounts SET balance = balance + 30 WHERE id = 2;"];
    const out: typeof log = [];
    let failed = false;
    for (const s of steps) {
      const r = await execSql(s);
      out.push({ sql: s, ok: r.ok, text: r.ok ? undefined : r.error });
      if (!r.ok) {
        failed = true;
        break;
      }
    }
    const end = failed ? "ROLLBACK;" : "COMMIT;";
    const r = await execSql(end);
    out.push({ sql: end, ok: r.ok, text: failed ? t("dbstudio.rolledBack") : t("dbstudio.committed") });
    setLog(out);
    show();
  };

  return (
    <div className="lab-grid-2">
      <div className="card">
        <h3 className="lab-section-title">{t("dbstudio.txReal")}</h3>
        <p className="small">{t("dbstudio.txRealHelp")}</p>
        <div className="row wrap">
          <button type="button" className="btn primary" onClick={() => transfer(false)}>
            {t("dbstudio.transferOk")}
          </button>
          <button type="button" className="btn" onClick={() => transfer(true)}>
            {t("dbstudio.transferFail")}
          </button>
          <button type="button" className="btn" onClick={() => execSql("UPDATE accounts SET balance = 100 WHERE id = 1; UPDATE accounts SET balance = 50 WHERE id = 2;").then(show)}>
            ↺ {t("lab.reset")}
          </button>
        </div>
        <ol className="lab-mono small mt">
          {log.map((x, i) => (
            <li key={i} className={x.ok ? "" : "err-text"}>
              {x.sql} {x.text && <span className="muted">— {x.text}</span>}
            </li>
          ))}
        </ol>
        {accounts && <ResultTable r={accounts} />}
      </div>
      <div className="card">
        <h3 className="lab-section-title">{t("dbstudio.isolation")}</h3>
        <div className="lab-toolbar">
          <select className="lab-select" value={anomaly} onChange={(e) => (setAnomaly(e.target.value as Anomaly), setStep(0))} aria-label={t("dbstudio.anomaly")}>
            {ANOMALIES.map((a) => (
              <option key={a} value={a}>
                {t(`dbstudio.anomaly.${a}`)}
              </option>
            ))}
          </select>
          <select className="lab-select" value={level} onChange={(e) => (setLevel(e.target.value as Isolation), setStep(0))} aria-label={t("dbstudio.level")}>
            {LEVELS.map((x) => (
              <option key={x} value={x}>
                {x.replace(/-/g, " ").toUpperCase()}
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={() => setStep((s) => Math.min(sc.steps.length, s + 1))} disabled={step >= sc.steps.length}>
            {t("player.next")} ▶
          </button>
          <button type="button" className="btn" onClick={() => setStep(0)}>
            ↺
          </button>
        </div>
        <div className="db-tx">
          <div className="small muted">Session A</div>
          <div className="small muted">Session B</div>
          {sc.steps.slice(0, step).map((s, i) => (
            <div key={i} className={`db-tx-row ${s.who}`}>
              <code>{s.sql}</code>
              {s.result && <div className={`lab-pill ${s.result.includes("←") ? "bad" : "ok"}`}>→ {s.result}</div>}
            </div>
          ))}
        </div>
        {step >= sc.steps.length && <p className={`lab-feedback ${sc.happened ? "bad" : "ok"}`}>{sc.happened ? t("dbstudio.anomalyHappened") : t("dbstudio.anomalyPrevented")}</p>}
        <table className="lab-table small mt">
          <thead>
            <tr>
              <th />
              {ANOMALIES.map((a) => (
                <th key={a}>{t(`dbstudio.anomaly.${a}`)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {LEVELS.map((lv) => (
              <tr key={lv} className={lv === level ? "db-hi" : undefined}>
                <th>{lv.replace(/-/g, " ")}</th>
                {ANOMALIES.map((a) => (
                  <td key={a}>{ALLOWS[lv].includes(a) ? "⚠ possible" : "✓ prevented"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
