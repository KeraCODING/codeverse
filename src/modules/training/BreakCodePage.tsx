import { useState } from "react";
import { useRouteParams } from "../../app/router";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { notify, useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { Rich } from "../../ui/CodeBlock";
import { CodeEditor } from "../../ui/editor/CodeEditor";
import { runCode } from "../../runtime";
import { BUGS, buildTestProgram, readReport, type BugChallenge, type BugKind, type TestReport } from "./breakcode";
import "./training.css";

const KINDS: BugKind[] = ["syntax", "logic", "runtime", "type", "algorithm", "query", "integration"];

export default function BreakCodePage() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [id] = useRouteParams();
  const [solved] = useLocalState<string[]>("cv.breakcode.solved", []);
  const [kind, setKind] = useState<BugKind | "all">("all");
  const c = BUGS.find((x) => x.id === id);
  if (c) return <ChallengeView key={c.id} c={c} />;
  const list = BUGS.filter((x) => kind === "all" || x.kind === kind);
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.breakcode.title")}</h1>
        <p className="muted">{t("breakcode.intro")}</p>
        <p className="small">{t("lab.progress", { done: solved.length, total: BUGS.length })}</p>
      </header>
      <div className="tabs" role="tablist" aria-label={t("breakcode.kind")}>
        {(["all", ...KINDS] as const).map((k) => (
          <button key={k} type="button" role="tab" className="tab" aria-selected={kind === k} onClick={() => setKind(k)}>
            {k === "all" ? t("lab.all") : t(`breakcode.kind.${k}`)}
          </button>
        ))}
      </div>
      <ul className="tile-grid mt">
        {list.map((x) => (
          <li key={x.id}>
            <a className="tile" href={`#/breakcode/${x.id}`}>
              <span className="tile-title">
                {solved.includes(x.id) ? "✓ " : ""}
                {tx(x.title)}
              </span>
              <span className="tile-desc">{tx(x.task)}</span>
              <span className="small">
                <span className="lab-pill">{x.lang}</span> <span className="lab-pill warn">{t(`breakcode.kind.${x.kind}`)}</span> <span className="lab-pill">{t(`lab.level.${x.level}`)}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ChallengeView({ c }: { c: BugChallenge }) {
  const { t } = useI18n();
  const { tx } = useContent();
  useActivity("breakcode", c.id, tx(c.title));
  const [code, setCode] = useState(c.buggy);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<TestReport | null>(null);
  const [out, setOut] = useState("");
  const [err, setErr] = useState("");
  const [hints, setHints] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [reveal, setReveal] = useState(false);
  const [solved, setSolved] = useLocalState<string[]>("cv.breakcode.solved", []);
  const idx = BUGS.indexOf(c);
  const next = BUGS[idx + 1];

  const run = async () => {
    setBusy(true);
    const res = await runCode(c.lang, buildTestProgram(c, code));
    setBusy(false);
    setAttempts((a) => a + 1);
    setOut(res.output);
    setErr(res.error ? `${res.error.name}: ${res.error.message}${res.error.line ? ` (${t("breakcode.line", { n: res.error.line })})` : ""}` : res.timedOut ? t("breakcode.timeout") : "");
    const rep = readReport(c, res.output, res.ok);
    setReport(rep);
    if (rep.ok && !solved.includes(c.id)) {
      setSolved((s) => [...s, c.id]);
      notify({ title: t("breakcode.solvedNotice", { title: tx(c.title) }), href: `#/breakcode/${c.id}` });
    }
  };

  return (
    <section className="page" aria-labelledby="page-title">
      <nav className="crumbs" aria-label={t("content.breadcrumb")}>
        <a href="#/breakcode">{t("module.breakcode.title")}</a> <span aria-hidden="true">/</span> <span>{tx(c.title)}</span>
      </nav>
      <header className="page-head">
        <h1 id="page-title">{tx(c.title)}</h1>
        <p>
          <Rich text={tx(c.task)} />
        </p>
        <p className="small">
          <span className="lab-pill">{c.lang}</span> <span className="lab-pill warn">{t(`breakcode.kind.${c.kind}`)}</span> <span className="lab-pill">{t(`lab.level.${c.level}`)}</span> {solved.includes(c.id) && <span className="lab-pill ok">✓ {t("lab.solved")}</span>}
        </p>
      </header>
      <div className="lab-grid">
        <div className="card">
          <CodeEditor value={code} onChange={setCode} lang={c.lang} label={t("lab.code")} />
          <div className="row wrap mt">
            <button type="button" className="btn primary" onClick={run} disabled={busy}>
              {busy ? "…" : `▶ ${t("breakcode.runTests")}`}
            </button>
            <button type="button" className="btn" onClick={() => (setCode(c.buggy), setReport(null), setOut(""), setErr(""))}>
              ↺ {t("lab.reset")}
            </button>
          </div>
          {err && (
            <p className="lab-feedback bad lab-mono" role="alert">
              {err}
            </p>
          )}
          {report && (
            <div className={`lab-feedback ${report.ok ? "ok" : "bad"}`} role="status">
              <b>{report.ok ? t("breakcode.allPass") : t("breakcode.someFail", { passed: report.passed, total: report.total })}</b>
              {c.lang !== "sql" && out && <pre className="lab-mono tr-test-out">{out}</pre>}
              {c.lang === "sql" && !report.ok && (
                <div className="lab-grid-2 mt">
                  <div>
                    <div className="small muted">{t("breakcode.expected")}</div>
                    <pre className="lab-mono">{c.tests}</pre>
                  </div>
                  <div>
                    <div className="small muted">{t("breakcode.actual")}</div>
                    <pre className="lab-mono">{out || "—"}</pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="card">
          <h2 className="lab-section-title">{t("breakcode.tests")}</h2>
          <pre className="lab-mono tr-tests">{c.lang === "sql" ? t("breakcode.sqlExpect") + "\n\n" + c.tests : c.tests}</pre>
          <h2 className="lab-section-title">{t("breakcode.hints")}</h2>
          {c.hints.slice(0, hints).map((h, i) => (
            <p key={i} className="hint">
              💡 <Rich text={tx(h)} />
            </p>
          ))}
          {hints < c.hints.length && (
            <button type="button" className="btn" onClick={() => setHints((h) => h + 1)}>
              {t("breakcode.nextHint")}
            </button>
          )}
          <h2 className="lab-section-title">{t("lab.explanation")}</h2>
          {report?.ok || reveal ? (
            <div className="lab-explain">
              <Rich text={tx(c.explain)} />
              {reveal && !report?.ok && (
                <>
                  <p className="small muted mt">{t("breakcode.solution")}</p>
                  <pre className="lab-mono">{c.solution}</pre>
                </>
              )}
            </div>
          ) : (
            <button type="button" className="btn" disabled={attempts === 0} onClick={() => setReveal(true)} title={attempts === 0 ? t("lab.answerLocked") : undefined}>
              {t("lab.showAnswer")}
            </button>
          )}
          {next && (
            <p className="mt">
              <a className="btn" href={`#/breakcode/${next.id}`}>
                {t("handbook.next")}: {tx(next.title)} →
              </a>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
