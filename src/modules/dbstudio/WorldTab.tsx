import { useEffect, useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { PlayerBar } from "../../ui/player/PlayerBar";
import { useStepPlayer } from "../../ui/player/useStepPlayer";
import { execSql, type QueryResult } from "./session";

type Op = "lookup" | "scan" | "join" | "group";
interface WFrame {
  hiUsers: number[];
  hiOrders: number[];
  okUsers: number[];
  okOrders: number[];
  out: string[];
  note: string;
}

const SQL: Record<Op, string> = {
  lookup: "SELECT * FROM users WHERE id = 3;",
  scan: "SELECT * FROM users WHERE city = 'Baku';",
  join: "SELECT o.id, u.name, o.status FROM orders o JOIN users u ON u.id = o.user_id;",
  group: "SELECT user_id, COUNT(*) FROM orders GROUP BY user_id;",
};

export function WorldTab() {
  const { t } = useI18n();
  const [users, setUsers] = useState<QueryResult | null>(null);
  const [orders, setOrders] = useState<QueryResult | null>(null);
  const [op, setOp] = useState<Op>("join");
  useEffect(() => {
    execSql("SELECT id, name, city FROM users ORDER BY id; SELECT id, user_id, status FROM orders ORDER BY id;").then((r) => {
      setUsers(r.results[0] ?? null);
      setOrders(r.results[1] ?? null);
    });
  }, []);

  const frames = useMemo<WFrame[]>(() => {
    if (!users || !orders) return [];
    const U = users.values, O = orders.values;
    const f: WFrame[] = [];
    const base = { hiUsers: [], hiOrders: [], okUsers: [], okOrders: [], out: [] as string[] };
    if (op === "lookup") {
      // B-tree index on the primary key: binary-search-like descent
      let lo = 0, hi = U.length - 1;
      const path: number[] = [];
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        path.push(mid);
        f.push({ ...base, hiUsers: [...path], note: t("dbworld.indexStep", { id: String(U[mid][0]) }) });
        if (Number(U[mid][0]) === 3) {
          f.push({ ...base, okUsers: [mid], out: [U[mid].join(" | ")], note: t("dbworld.found", { n: path.length, total: U.length }) });
          break;
        }
        if (Number(U[mid][0]) < 3) lo = mid + 1;
        else hi = mid - 1;
      }
    } else if (op === "scan") {
      const ok: number[] = [], out: string[] = [];
      U.forEach((row, i) => {
        const hit = row[2] === "Baku";
        if (hit) {
          ok.push(i);
          out.push(row.join(" | "));
        }
        f.push({ ...base, hiUsers: [i], okUsers: [...ok], out: [...out], note: t(hit ? "dbworld.scanHit" : "dbworld.scanMiss", { row: String(row[1]) }) });
      });
      f.push({ ...base, okUsers: ok, out, note: t("dbworld.scanDone", { n: U.length }) });
    } else if (op === "join") {
      const out: string[] = [];
      O.forEach((o, i) => {
        f.push({ ...base, hiOrders: [i], out: [...out], note: t("dbworld.joinTake", { id: String(o[0]), uid: String(o[1]) }) });
        const ui = U.findIndex((u) => u[0] === o[1]);
        out.push(`${o[0]} | ${U[ui]?.[1]} | ${o[2]}`);
        f.push({ ...base, hiOrders: [i], okUsers: ui >= 0 ? [ui] : [], out: [...out], note: t("dbworld.joinMatch", { name: String(U[ui]?.[1]) }) });
      });
      f.push({ ...base, out, note: t("dbworld.joinDone", { n: out.length }) });
    } else {
      const counts = new Map<unknown, number>();
      O.forEach((o, i) => {
        counts.set(o[1], (counts.get(o[1]) ?? 0) + 1);
        f.push({ ...base, hiOrders: [i], out: [...counts].map(([k, v]) => `${k} | ${v}`), note: t("dbworld.groupAdd", { uid: String(o[1]) }) });
      });
      f.push({ ...base, out: [...counts].map(([k, v]) => `${k} | ${v}`), note: t("dbworld.groupDone", { n: counts.size }) });
    }
    return f;
  }, [users, orders, op, t]);

  const p = useStepPlayer(Math.max(1, frames.length), 800);
  const fr = frames[p.index];
  if (!users || !orders || !fr) return <p className="loading">…</p>;
  const Table = ({ name, r, hi, ok }: { name: string; r: QueryResult; hi: number[]; ok: number[] }) => (
    <div className="dbw-table">
      <div className="dbw-title">{name}</div>
      <table>
        <thead>
          <tr>
            {r.columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {r.values.map((row, i) => (
            <tr key={i} className={ok.includes(i) ? "ok" : hi.includes(i) ? "hi" : undefined}>
              {row.map((v, j) => (
                <td key={j}>{v === null ? "NULL" : String(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <div>
      <p className="lab-explain">{t("dbworld.intro")}</p>
      <div className="lab-toolbar">
        {(Object.keys(SQL) as Op[]).map((o) => (
          <button key={o} type="button" className={`btn${op === o ? " primary" : ""}`} onClick={() => (setOp(o), p.reset())}>
            {t(`dbworld.op.${o}`)}
          </button>
        ))}
      </div>
      <pre className="lab-mono db-ddl">{SQL[op]}</pre>
      <div className="dbw holo">
        <Table name="users" r={users} hi={fr.hiUsers} ok={fr.okUsers} />
        <div className="dbw-arrow" aria-hidden="true">
          ⇄
        </div>
        <Table name="orders" r={orders} hi={fr.hiOrders} ok={fr.okOrders} />
        <div className="dbw-table out">
          <div className="dbw-title">{t("dbworld.result")}</div>
          <pre>{fr.out.join("\n") || "—"}</pre>
        </div>
      </div>
      <PlayerBar p={p} />
      <p className="lab-explain" aria-live="polite">
        {fr.note}
      </p>
    </div>
  );
}
