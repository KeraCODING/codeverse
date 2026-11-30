import { useI18n } from "../../core/i18n/i18n";
import { useContent } from "../../content/useContent";
import { learningPath, prereqsOf, relatedOf, topic, unlocksOf, type Topic } from "./topics";

export function TopicPanel({ t: tp, progress, learned, toggle, onSelect }: { t: Topic; progress: Map<string, number>; learned: string[]; toggle: (id: string) => void; onSelect: (id: string) => void }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const pct = Math.round((progress.get(tp.id) ?? 0) * 100);
  const path = learningPath(tp.id);
  const missing = path.filter((id) => (progress.get(id) ?? 0) < 1);
  const Chip = ({ id }: { id: string }) => {
    const x = topic(id)!;
    const p = progress.get(id) ?? 0;
    return (
      <button type="button" className={`kg-chip${p >= 1 ? " done" : p > 0 ? " part" : ""}`} onClick={() => onSelect(id)}>
        {p >= 1 ? "✓ " : ""}
        {x.name}
      </button>
    );
  };
  return (
    <div className="kg-panel">
      <div className="row between">
        <h2 className="kg-title">{tp.name}</h2>
        <span className="lab-pill">{t(`knowledge.kind.${tp.kind}`)}</span>
      </div>
      <p>{tx(tp.desc)}</p>
      <p className="small">
        {t("knowledge.difficulty")}: {"●".repeat(tp.level)}
        {"○".repeat(4 - tp.level)} · {t(`knowledge.galaxy.${tp.galaxy}`)}
      </p>
      <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t("knowledge.progress")}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <p className="small muted">{t("knowledge.progressPct", { n: pct })}</p>
      <div className="row wrap">
        {tp.href && (
          <a className="btn primary" href={tp.href}>
            {t("knowledge.open")} →
          </a>
        )}
        {!tp.lang && (
          <button type="button" className="btn" onClick={() => toggle(tp.id)} aria-pressed={learned.includes(tp.id)}>
            {learned.includes(tp.id) ? `✓ ${t("knowledge.learned")}` : t("knowledge.markLearned")}
          </button>
        )}
      </div>
      {prereqsOf(tp.id).length > 0 && (
        <>
          <h3 className="lab-section-title">{t("knowledge.prereqs")}</h3>
          <div className="chips">{prereqsOf(tp.id).map((id) => <Chip key={id} id={id} />)}</div>
        </>
      )}
      {unlocksOf(tp.id).length > 0 && (
        <>
          <h3 className="lab-section-title">{t("knowledge.unlocks")}</h3>
          <div className="chips">{unlocksOf(tp.id).map((id) => <Chip key={id} id={id} />)}</div>
        </>
      )}
      {relatedOf(tp.id).length > 0 && (
        <>
          <h3 className="lab-section-title">{t("knowledge.related")}</h3>
          <div className="chips">{relatedOf(tp.id).map((id) => <Chip key={id} id={id} />)}</div>
        </>
      )}
      <h3 className="lab-section-title">{t("knowledge.path")}</h3>
      {missing.length <= 1 && (progress.get(tp.id) ?? 0) >= 1 ? (
        <p className="small ok-text">{t("knowledge.allDone")}</p>
      ) : (
        <ol className="kg-path small">
          {path.map((id) => (
            <li key={id} className={(progress.get(id) ?? 0) >= 1 ? "done" : "todo"}>
              <button type="button" className="link" onClick={() => onSelect(id)}>
                {topic(id)!.name}
              </button>{" "}
              {(progress.get(id) ?? 0) >= 1 ? "✓" : (progress.get(id) ?? 0) > 0 ? `${Math.round((progress.get(id) ?? 0) * 100)}%` : ""}
            </li>
          ))}
        </ol>
      )}
      {missing.length > 1 && <p className="small">{t("knowledge.missing", { n: missing.length - ((progress.get(tp.id) ?? 0) < 1 ? 1 : 0) })}</p>}
    </div>
  );
}
