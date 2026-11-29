import { useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { MiniMongo, MiniRedis } from "./nosql";

const MONGO_SEED = {
  users: [
    { name: "Aysel", age: 24, city: "Baku", tags: ["js", "react"] },
    { name: "Murad", age: 31, city: "Ganja", tags: ["go"] },
    { name: "Leyla", age: 19, city: "Baku", tags: ["python", "ml"] },
  ],
  orders: [
    { user: "Aysel", total: 14.5, items: [{ product: "Pen", qty: 5 }, { product: "Notebook", qty: 1 }], status: "paid" },
    { user: "Murad", total: 45, items: [{ product: "Backpack", qty: 1 }], status: "new" },
  ],
};

const MONGO_EXAMPLES = [
  "db.users.find({ age: { $gt: 20 } })",
  "db.users.find({ city: 'Baku' }, { name: 1, _id: 0 }).sort({ age: -1 })",
  "db.users.find({ tags: 'python' })",
  "db.orders.find({ 'items.product': { $exists: true }, total: { $gte: 20 } })",
  "db.users.insertOne({ name: 'Nigar', age: 27, city: 'Baku' })",
  "db.users.updateOne({ name: 'Leyla' }, { $inc: { age: 1 }, $push: { tags: 'sql' } })",
  "db.users.countDocuments({ city: 'Baku' })",
  "show collections",
];
const REDIS_EXAMPLES = ["SET page:views 100", "INCR page:views", "SET session:42 token EX 60", "TTL session:42", "RPUSH jobs email resize report", "LPOP jobs", "LRANGE jobs 0 -1", "HSET user:1 name Aysel city Baku", "HGETALL user:1", "SADD online 1 3 5", "SMEMBERS online", "KEYS *"];

export function NoSqlTab() {
  const { t } = useI18n();
  const mongo = useRef(new MiniMongo(MONGO_SEED));
  const redis = useRef(new MiniRedis());
  const [mLog, setMLog] = useState<{ cmd: string; out: string; err?: boolean }[]>([]);
  const [rLog, setRLog] = useState<{ cmd: string; out: string; err?: boolean }[]>([]);
  const [mCmd, setMCmd] = useState(MONGO_EXAMPLES[0]);
  const [rCmd, setRCmd] = useState(REDIS_EXAMPLES[0]);

  const runMongo = (cmd = mCmd) => {
    try {
      setMLog((l) => [...l, { cmd, out: JSON.stringify(mongo.current.run(cmd), null, 2) }].slice(-30));
    } catch (e) {
      setMLog((l) => [...l, { cmd, out: (e as Error).message, err: true }].slice(-30));
    }
  };
  const runRedis = (cmd = rCmd) => {
    try {
      setRLog((l) => [...l, { cmd, out: redis.current.run(cmd) }].slice(-40));
    } catch (e) {
      setRLog((l) => [...l, { cmd, out: `(error) ${(e as Error).message}`, err: true }].slice(-40));
    }
  };

  return (
    <div>
      <p className="lab-explain">{t("dbstudio.nosqlIntro")}</p>
      <div className="lab-grid-2 mt">
        <div className="card">
          <h3 className="lab-section-title">MongoDB shell ({t("dbstudio.document")})</h3>
          <div className="db-shell" role="log">
            {mLog.map((x, i) => (
              <div key={i}>
                <div className="db-shell-cmd">&gt; {x.cmd}</div>
                <pre className={x.err ? "err-text" : undefined}>{x.out}</pre>
              </div>
            ))}
          </div>
          <form className="lab-toolbar" onSubmit={(e) => (e.preventDefault(), runMongo())}>
            <input className="lab-input lab-mono" style={{ flex: 1 }} value={mCmd} onChange={(e) => setMCmd(e.target.value)} aria-label="Mongo command" />
            <button className="btn primary">{t("lab.run")}</button>
          </form>
          <div className="chips">
            {MONGO_EXAMPLES.map((x) => (
              <button key={x} type="button" className="lab-pill" onClick={() => (setMCmd(x), runMongo(x))}>
                {x.length > 42 ? `${x.slice(0, 40)}…` : x}
              </button>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 className="lab-section-title">Redis CLI ({t("dbstudio.keyValue")})</h3>
          <div className="db-shell" role="log">
            {rLog.map((x, i) => (
              <div key={i}>
                <div className="db-shell-cmd">127.0.0.1:6379&gt; {x.cmd}</div>
                <pre className={x.err ? "err-text" : undefined}>{x.out}</pre>
              </div>
            ))}
          </div>
          <form className="lab-toolbar" onSubmit={(e) => (e.preventDefault(), runRedis())}>
            <input className="lab-input lab-mono" style={{ flex: 1 }} value={rCmd} onChange={(e) => setRCmd(e.target.value)} aria-label="Redis command" />
            <button className="btn primary">{t("lab.run")}</button>
            <button type="button" className="btn" onClick={() => (redis.current.tick(30), setRLog((l) => [...l, { cmd: "# +30 s", out: t("dbstudio.timePassed") }]))}>
              ⏱ +30 s
            </button>
          </form>
          <div className="chips">
            {REDIS_EXAMPLES.map((x) => (
              <button key={x} type="button" className="lab-pill" onClick={() => (setRCmd(x), runRedis(x))}>
                {x}
              </button>
            ))}
          </div>
        </div>
      </div>
      <table className="lab-table mt small">
        <thead>
          <tr>
            <th />
            <th>SQL (PostgreSQL, MySQL…)</th>
            <th>{t("dbstudio.document")} (MongoDB)</th>
            <th>{t("dbstudio.keyValue")} (Redis)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>{t("dbstudio.cmp.model")}</th>
            <td>{t("dbstudio.cmp.sqlModel")}</td>
            <td>{t("dbstudio.cmp.docModel")}</td>
            <td>{t("dbstudio.cmp.kvModel")}</td>
          </tr>
          <tr>
            <th>{t("dbstudio.cmp.best")}</th>
            <td>{t("dbstudio.cmp.sqlBest")}</td>
            <td>{t("dbstudio.cmp.docBest")}</td>
            <td>{t("dbstudio.cmp.kvBest")}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
