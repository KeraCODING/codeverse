import { useRouteParams, navigate } from "../../app/router";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { QueryTab } from "./QueryTab";
import { Designer } from "./Designer";
import { IndexesTab } from "./IndexesTab";
import { TxTab } from "./TxTab";
import { NormalTab } from "./NormalTab";
import { NoSqlTab } from "./NoSqlTab";
import { WorldTab } from "./WorldTab";
import "./dbstudio.css";

const TABS = ["query", "designer", "world", "indexes", "transactions", "normalization", "nosql"] as const;
type Tab = (typeof TABS)[number];

export default function DbStudioPage() {
  const { t } = useI18n();
  const [param] = useRouteParams();
  const tab: Tab = (TABS as readonly string[]).includes(param) ? (param as Tab) : "query";
  useActivity("dbstudio", tab, `${t("module.dbstudio.title")} · ${t(`dbstudio.tab.${tab}`)}`);
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.dbstudio.title")}</h1>
        <p className="muted">{t("dbstudio.intro")}</p>
      </header>
      <div className="tabs" role="tablist" aria-label={t("module.dbstudio.title")}>
        {TABS.map((x) => (
          <button key={x} type="button" role="tab" className="tab" aria-selected={tab === x} onClick={() => navigate(`dbstudio/${x}`)}>
            {t(`dbstudio.tab.${x}`)}
          </button>
        ))}
      </div>
      <div className="mt">
        {tab === "query" && <QueryTab />}
        {tab === "designer" && <Designer />}
        {tab === "world" && <WorldTab />}
        {tab === "indexes" && <IndexesTab />}
        {tab === "transactions" && <TxTab />}
        {tab === "normalization" && <NormalTab />}
        {tab === "nosql" && <NoSqlTab />}
      </div>
    </section>
  );
}
