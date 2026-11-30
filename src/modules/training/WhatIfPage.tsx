import { useState } from "react";
import { useRouteParams } from "../../app/router";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { Rich } from "../../ui/CodeBlock";
import { CodeEditor } from "../../ui/editor/CodeEditor";
import { runCode } from "../../runtime";
import { EXPERIMENTS, diffLines, diffVars, firstDivergence, parseTrace, pythonTraceProgram, type Experiment, type TraceResult } from "./whatif";
import "./training.css";

interface Side {
  trace: TraceResult;
  error: string;
  ms: number;
}

async function execute(lang: Experiment["lang"], code: string): Promise<Side> {
  if (lang === "python") {
    const r = await runCode("python", pythonTraceProgram(code));
    const trace = parseTrace(r.output);
    const e = trace.error ? `${trace.error[0]}: ${trace.error[1]}${trace.error[2] ? ` (line ${trace.error[2]})` : ""}` : r.error ? `${r.error.name}: ${r.error.message}` : "";
    return { trace, error: e, ms: r.durationMs };
  }
  const r = await runCode("javascript", code);
  return { trace: { output: r.output, events: [], error: null, final: {} }, error: r.error ? `${r.error.name}: ${r.error.message}` : r.timedOut ? "Timeout" : "", ms: r.durationMs };
}

export default function WhatIfPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [id] = useRouteParams();
  const ex = EXPERIMENTS.find((x) => x.id === id) ?? EXPERIMENTS[0];
  useActivity("whatif", ex.id, tx(ex.title));
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.whatif.title")}</h1>
        <p className="muted">{t("whatif.intro")}</p>
      </header>
      <div className="tabs" role="tablist" aria-label={t("whatif.experiments")}>
        {EXPERIMENTS.map((x) => (
          <a key={x.id} role="tab" className="tab" aria-selected={x.id === ex.id} href={`#/whatif/${x.id}`}>
            {tx(x.title)}
          </a>
        ))}
      </div>
      <Lab key={ex.id} ex={ex} />
    </section>
  );
}

function Lab({ ex }: { ex: Experiment }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const [a, setA] = useState(ex.code);
  const [b, setB] = useState(ex.tweaks[0] ? ex.code.replace(ex.tweaks[0].from, ex.tweaks[0].to) : ex.code);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<[Side, Side] | null>(null);
  const [step, setStep] = useState(0);

  const run = async () => {
    setBusy(true);
    const ra = await execute(ex.lang, a);
    const rb = await execute(ex.lang, b);
    setRes([ra, rb]);
    setStep(0);
    setBusy(false);
  };

  const pathA = res?.[0].trace.events.map((e) => e[0]) ?? [];
  const pathB = res?.[1].trace.events.map((e) => e[0]) ?? [];
  const div = res ? firstDivergence(pathA, pathB) : -1;
  const maxSteps = Math.max(pathA.length, pathB.length);
  const ev = (side: 0 | 1) => res?.[side].trace.events[Math.min(step, (side ? pathB : pathA).length - 1)];

  return (
    <div className="mt">
      <p className="lab-explain">
        <Rich text={tx(ex.intro)} />
      </p>
      <div className="lab-toolbar">
        <span className="small muted">{t("whatif.tryThis")}</span>
        {ex.tweaks.map((tw, i) => (
          <button key={i} type="button" className="btn" onClick={() => setB(a.includes(tw.from) ? a.replace(tw.from, tw.to) : b.replace(tw.from, tw.to))}>
            {tx(tw.label)}
          </button>
        ))}
        <button type="button" className="btn" onClick={() => setB(a)}>
          {t("whatif.copyOriginal")}
        </button>
      </div>
      <div className="lab-grid-2">
        <div className="card">
          <h2 className="lab-section-title">{t("whatif.before")}</h2>
          <CodeEditor value={a} onChange={setA} lang={ex.lang} label={t("whatif.before")} minLines={7} onRun={run} />
        </div>
        <div className="card">
          <h2 className="lab-section-title">{t("whatif.after")}</h2>
          <CodeEditor value={b} onChange={setB} lang={ex.lang} label={t("whatif.after")} minLines={7} onRun={run} />
        </div>
      </div>
      <div className="row wrap mt">
        <button type="button" className="btn primary" onClick={run} disabled={busy}>
          {busy ? t("whatif.running") : `▶ ${t("whatif.runBoth")}`}
        </button>
        {ex.lang === "python" && <span className="small muted">{t("whatif.pythonNote")}</span>}
      </div>

      {res && (
        <>
          <div className="card mt">
            <h2 className="lab-section-title">{t("whatif.outputs")}</h2>
            <table className="lab-table tr-diff">
              <thead>
                <tr>
                  <th>{t("whatif.before")}</th>
                  <th>{t("whatif.after")}</th>
                </tr>
              </thead>
              <tbody>
                {diffLines(res[0].trace.output, res[1].trace.output).map((d, i) => (
                  <tr key={i} className={d.same ? "" : "changed"}>
                    <td className="lab-mono">{d.a || " "}</td>
                    <td className="lab-mono">{d.b || " "}</td>
                  </tr>
                ))}
                {(res[0].error || res[1].error) && (
                  <tr className="changed">
                    <td className="lab-mono err-text">{res[0].error}</td>
                    <td className="lab-mono err-text">{res[1].error}</td>
                  </tr>
                )}
              </tbody>
            </table>
            <p className="small mt">{diffLines(res[0].trace.output, res[1].trace.output).every((d) => d.same) && res[0].error === res[1].error ? t("whatif.sameOutput") : t("whatif.diffOutput")}</p>
          </div>

          {ex.lang === "python" && (
            <>
              <div className="lab-grid-2 mt">
                <div className="card">
                  <h2 className="lab-section-title">{t("whatif.variables")}</h2>
                  <table className="lab-table">
                    <thead>
                      <tr>
                        <th>{t("lab.name")}</th>
                        <th>{t("whatif.before")}</th>
                        <th>{t("whatif.after")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {diffVars(res[0].trace.final, res[1].trace.final).map((v) => (
                        <tr key={v.name} className={v.same ? "" : "changed"}>
                          <th>
                            <code>{v.name}</code>
                          </th>
                          <td className="lab-mono">{v.a ?? "—"}</td>
                          <td className="lab-mono">{v.b ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="card">
                  <h2 className="lab-section-title">{t("whatif.path")}</h2>
                  <div className="lab-stat-row">
                    <div className="lab-stat">
                      <b>{pathA.length}</b>
                      <span>{t("whatif.stepsBefore")}</span>
                    </div>
                    <div className="lab-stat">
                      <b>{pathB.length}</b>
                      <span>{t("whatif.stepsAfter")}</span>
                    </div>
                    <div className="lab-stat">
                      <b>{div < 0 ? "—" : div + 1}</b>
                      <span>{t("whatif.divergence")}</span>
                    </div>
                  </div>
                  <PathStrip label={t("whatif.before")} path={pathA} other={pathB} />
                  <PathStrip label={t("whatif.after")} path={pathB} other={pathA} />
                </div>
              </div>
              {maxSteps > 0 && (
                <div className="card mt">
                  <h2 className="lab-section-title">{t("whatif.stepper")}</h2>
                  <div className="lab-toolbar">
                    <button type="button" className="btn" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                      ◀
                    </button>
                    <input type="range" min={0} max={maxSteps - 1} value={step} onChange={(e) => setStep(Number(e.target.value))} className="player-scrub" aria-label={t("player.position")} />
                    <button type="button" className="btn" onClick={() => setStep((s) => Math.min(maxSteps - 1, s + 1))} disabled={step >= maxSteps - 1}>
                      ▶
                    </button>
                    <span className="small muted">{t("player.step", { n: step + 1, total: maxSteps })}</span>
                  </div>
                  <div className="lab-grid-2">
                    {([0, 1] as const).map((side) => {
                      const code = side ? b : a;
                      const e = ev(side);
                      const done = step >= (side ? pathB : pathA).length;
                      return (
                        <div key={side}>
                          <pre className="trace-code">
                            {code.split("\n").map((line, i) => (
                              <div key={i} data-active={!done && e?.[0] === i + 1} data-error={res[side].trace.error?.[2] === i + 1}>
                                <span className="ln">{i + 1}</span>
                                {line}
                              </div>
                            ))}
                          </pre>
                          <p className="small lab-mono">{done ? t("whatif.finished") : e ? Object.entries(e[2]).map(([k, v]) => `${k} = ${v}`).join(",  ") || "—" : "—"}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

function PathStrip({ label, path, other }: { label: string; path: number[]; other: number[] }) {
  const shown = path.slice(0, 120);
  return (
    <div className="tr-path">
      <span className="small muted">{label}:</span>
      <div className="tr-path-cells">
        {shown.map((ln, i) => (
          <span key={i} className={`tr-path-cell${other[i] !== ln ? " diff" : ""}`} title={`#${i + 1}: line ${ln}`}>
            {ln}
          </span>
        ))}
        {path.length > shown.length && <span className="small muted">+{path.length - shown.length}</span>}
      </div>
    </div>
  );
}
