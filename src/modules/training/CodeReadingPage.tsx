import { useMemo, useState } from "react";
import { useRouteParams } from "../../app/router";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import type { L } from "../../content/types";
import { CodeBlock, Rich } from "../../ui/CodeBlock";
import { READING, type Level, type ReadingExercise, type ReadingQuestion } from "./reading";
import "./training.css";

const LEVELS: Level[] = ["beginner", "intermediate", "advanced", "professional"];
const qKey = (ex: string, i: number) => `${ex}#${i}`;
const norm = (s: string) => s.replace(/\r/g, "").split("\n").map((x) => x.trim().replace(/\s+/g, " ")).join("\n").trim();

export default function CodeReadingPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [id] = useRouteParams();
  const [solved] = useLocalState<string[]>("cv.reading.solved", []);
  const [level, setLevel] = useState<Level | "all">("all");
  const ex = READING.find((x) => x.id === id);
  if (ex) return <ExerciseView key={ex.id} ex={ex} />;
  const totalQ = READING.reduce((s, x) => s + x.questions.length, 0);
  const list = READING.filter((x) => level === "all" || x.level === level);
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.codereading.title")}</h1>
        <p className="muted">{t("codereading.intro")}</p>
        <p className="small">{t("lab.progress", { done: solved.length, total: totalQ })}</p>
        <div className="bar" role="progressbar" aria-valuenow={solved.length} aria-valuemin={0} aria-valuemax={totalQ}>
          <span style={{ width: `${Math.round((solved.length / totalQ) * 100)}%` }} />
        </div>
      </header>
      <div className="tabs" role="tablist" aria-label={t("lab.level")}>
        {(["all", ...LEVELS] as const).map((lv) => (
          <button key={lv} type="button" role="tab" className="tab" aria-selected={level === lv} onClick={() => setLevel(lv)}>
            {lv === "all" ? t("lab.all") : t(`lab.level.${lv}`)}
          </button>
        ))}
      </div>
      <ul className="tile-grid mt">
        {list.map((x) => {
          const done = x.questions.filter((_, i) => solved.includes(qKey(x.id, i))).length;
          return (
            <li key={x.id}>
              <a className="tile" href={`#/codereading/${x.id}`}>
                <span className="tile-title">{tx(x.title)}</span>
                <span className="small muted">
                  <span className="lab-pill">{x.lang}</span> <span className="lab-pill">{t(`lab.level.${x.level}`)}</span>
                </span>
                <span className={`small ${done === x.questions.length ? "ok-text" : "muted"}`}>
                  {done === x.questions.length ? "✓ " : ""}
                  {t("lab.progress", { done, total: x.questions.length })}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ExerciseView({ ex }: { ex: ReadingExercise }) {
  const { t } = useI18n();
  const { tx } = useContent();
  useActivity("codereading", ex.id, tx(ex.title));
  const idx = READING.indexOf(ex);
  const next = READING[idx + 1];
  return (
    <section className="page" aria-labelledby="page-title">
      <nav className="crumbs" aria-label={t("content.breadcrumb")}>
        <a href="#/codereading">{t("module.codereading.title")}</a> <span aria-hidden="true">/</span> <span>{tx(ex.title)}</span>
      </nav>
      <header className="page-head">
        <h1 id="page-title">{tx(ex.title)}</h1>
        <p className="small">
          <span className="lab-pill">{ex.lang}</span> <span className="lab-pill">{t(`lab.level.${ex.level}`)}</span>
        </p>
      </header>
      <div className="lab-grid">
        <div className="card tr-sticky">
          <h2 className="lab-section-title">{t("lab.code")}</h2>
          <CodeBlock code={ex.code} lang={ex.lang} label={tx(ex.title)} />
          <p className="small muted">{t("codereading.noRun")}</p>
        </div>
        <div className="tr-questions">
          {ex.questions.map((q, i) => (
            <QuestionCard key={i} q={q} id={qKey(ex.id, i)} n={i + 1} />
          ))}
          {next && (
            <a className="btn" href={`#/codereading/${next.id}`}>
              {t("handbook.next")}: {tx(next.title)} →
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function QuestionCard({ q, id, n }: { q: ReadingQuestion; id: string; n: number }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const [solved, setSolved] = useLocalState<string[]>("cv.reading.solved", []);
  const [attempts, setAttempts] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState("");
  const [order, setOrder] = useState<number[]>([]);
  const [result, setResult] = useState<"ok" | "bad" | null>(solved.includes(id) ? "ok" : null);
  const [reveal, setReveal] = useState(false);
  const opt = (o: string | L) => (typeof o === "string" ? o : tx(o));

  const submit = () => {
    let ok = false;
    if (q.kind === "choice") ok = choice === q.answer;
    else if (q.kind === "output") ok = norm(text) === norm(q.answer);
    else ok = order.length === q.answer.length && order.every((x, i) => x === q.answer[i]);
    setAttempts((a) => a + 1);
    setResult(ok ? "ok" : "bad");
    if (ok && !solved.includes(id)) setSolved((s) => [...s, id]);
  };
  const canSubmit = q.kind === "choice" ? choice !== null : q.kind === "output" ? text.trim() !== "" : order.length === q.items.length;
  const answerText = useMemo(() => {
    if (q.kind === "choice") return opt(q.options[q.answer]);
    if (q.kind === "output") return q.answer;
    return q.answer.map((i) => q.items[i]).join(" → ");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <article className="card tr-q">
      <h2 className="tr-q-title">
        <span className="hb-num">{n}</span> <Rich text={tx(q.prompt)} />
      </h2>
      {q.kind === "choice" && (
        <div className="quiz-list" role="radiogroup">
          {q.options.map((o, i) => (
            <label key={i} className={`quiz-opt${result && choice === i ? (result === "ok" ? " ok" : " bad") : ""}`}>
              <input type="radio" name={id} checked={choice === i} onChange={() => (setChoice(i), setResult(null))} /> <Rich text={opt(o)} />
            </label>
          ))}
        </div>
      )}
      {q.kind === "output" && (
        <textarea className="lab-textarea tr-out" value={text} onChange={(e) => (setText(e.target.value), setResult(null))} rows={Math.max(2, q.answer.split("\n").length + 1)} aria-label={t("lab.yourAnswer")} spellCheck={false} />
      )}
      {q.kind === "order" && (
        <div>
          <div className="tr-order-pool">
            {q.items.map((it, i) => (
              <button key={i} type="button" className="btn" disabled={order.includes(i)} onClick={() => (setOrder((o) => [...o, i]), setResult(null))}>
                {it}
              </button>
            ))}
          </div>
          <p className="tr-order-seq lab-mono">{order.length ? order.map((i) => q.items[i]).join(" → ") : "…"}</p>
          <button type="button" className="btn" onClick={() => (setOrder([]), setResult(null))} disabled={!order.length}>
            ↺ {t("lab.reset")}
          </button>
        </div>
      )}
      <div className="row wrap mt">
        <button type="button" className="btn primary" onClick={submit} disabled={!canSubmit}>
          {t("lab.check")}
        </button>
        <button type="button" className="btn" onClick={() => setReveal(true)} disabled={attempts === 0 || reveal} title={attempts === 0 ? t("lab.answerLocked") : undefined}>
          {t("lab.showAnswer")}
        </button>
      </div>
      {result && <p className={`lab-feedback ${result}`} role="status">{result === "ok" ? t("lab.correct") : t("lab.wrong")}</p>}
      {(result === "ok" || reveal) && (
        <div className="lab-explain mt">
          {reveal && result !== "ok" && (
            <p className="lab-mono">
              <b>{t("codereading.answer")}:</b> {answerText}
            </p>
          )}
          <Rich text={tx(q.explain)} />
        </div>
      )}
    </article>
  );
}
