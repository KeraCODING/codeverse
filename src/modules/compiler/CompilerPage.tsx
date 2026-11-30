import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { tokenizeLine } from "../../ui/highlight";
import { PlayerBar } from "../../ui/player/PlayerBar";
import { useStepPlayer } from "../../ui/player/useStepPlayer";
import { TreeView } from "../algoviz/views";
import type { TreeNode } from "../algoviz/types";
import { compile, instrText, irText, type Expr, type Program, type Stmt } from "./minilang";
import { LEXER_SAMPLES, SAMPLES } from "./samples";
import "./compiler.css";

const STAGES = ["source", "lexer", "parser", "semantic", "ir", "optimize", "codegen", "machine", "run"] as const;
type Stage = (typeof STAGES)[number];
const STAGE_OF_ERROR: Record<string, Stage> = { lexer: "lexer", parser: "parser", semantic: "semantic", runtime: "run" };

let nid = 0;
function exprNode(e: Expr): TreeNode {
  const id = `e${nid++}`;
  switch (e.kind) {
    case "Num":
      return { id, label: String(e.value), children: [] };
    case "Bool":
      return { id, label: String(e.value), children: [] };
    case "Var":
      return { id, label: e.name, children: [] };
    case "Unary":
      return { id, label: e.op, children: [exprNode(e.arg)] };
    case "Binary":
      return { id, label: e.op, children: [exprNode(e.left), exprNode(e.right)] };
  }
}
function stmtNode(s: Stmt): TreeNode {
  const id = `s${nid++}`;
  switch (s.kind) {
    case "Let":
      return { id, label: `let ${s.name}`, children: [exprNode(s.init)] };
    case "Assign":
      return { id, label: `${s.name} =`, children: [exprNode(s.value)] };
    case "Print":
      return { id, label: "print", children: [exprNode(s.value)] };
    case "If":
      return { id, label: "if", children: [exprNode(s.test), { id: `${id}t`, label: "then", children: s.then.map(stmtNode) }, ...(s.else ? [{ id: `${id}e`, label: "else", children: s.else.map(stmtNode) }] : [])] };
    case "While":
      return { id, label: "while", children: [exprNode(s.test), { id: `${id}b`, label: "body", children: s.body.map(stmtNode) }] };
  }
}
const astTree = (p: Program): TreeNode => ({ id: "prog", label: "Program", children: p.body.map(stmtNode) });

export default function CompilerPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  useActivity("compiler", "main", t("module.compiler.title"), "#/compiler");
  const [src, setSrc] = useState(SAMPLES[0].code);
  const result = useMemo(() => compile(src), [src]);
  const failAt = result.error ? STAGE_OF_ERROR[result.error.stage] : null;
  const lastOk = failAt ? STAGES.indexOf(failAt) : STAGES.length - 1;
  const p = useStepPlayer(lastOk + 1, 1500);
  const stage = STAGES[p.index];
  const tree = useMemo(() => (result.ast ? astTree(result.ast) : null), [result.ast]);

  return (
    <section className="page cp" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.compiler.title")}</h1>
        <p className="muted">{t("compiler.intro")}</p>
      </header>
      <div className="lab-toolbar">
        <span className="small muted">{t("compiler.examples")}</span>
        {SAMPLES.map((s) => (
          <button key={s.id} type="button" className="btn" onClick={() => (setSrc(s.code), p.reset())}>
            {tx(s.title)}
          </button>
        ))}
      </div>
      <div className="lab-grid">
        <div className="card">
          <h2 className="lab-section-title">{t("compiler.source")} (MiniLang)</h2>
          <textarea className="lab-textarea" value={src} onChange={(e) => setSrc(e.target.value)} rows={10} spellCheck={false} aria-label={t("compiler.source")} />
          <p className="small muted">{t("compiler.grammar")}</p>
          {result.error && (
            <p className="lab-feedback bad" role="alert">
              <b>{t(`compiler.stage.${STAGE_OF_ERROR[result.error.stage]}`)}:</b> {result.error.message}
              {result.error.line > 0 && ` — ${t("compiler.at", { line: result.error.line, col: result.error.col })}`}
            </p>
          )}
        </div>
        <nav className="card cp-pipeline" aria-label={t("compiler.pipeline")}>
          <ol>
            {STAGES.map((s, i) => (
              <li key={s}>
                <button type="button" className={`cp-stage${i === p.index ? " on" : ""}${i > lastOk ? " off" : ""}${failAt === s ? " fail" : ""}`} onClick={() => p.seek(i)} disabled={i > lastOk} aria-current={i === p.index}>
                  <span className="cp-num">{i + 1}</span> {t(`compiler.stage.${s}`)}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="card mt">
        <PlayerBar p={p} />
        <h2>{t(`compiler.stage.${stage}`)}</h2>
        <p className="lab-explain">{t(`compiler.explain.${stage}`)}</p>
        <div className="cp-body">
          {stage === "source" && <pre className="trace-code">{src.split("\n").map((l, i) => <div key={i} data-error={result.error?.line === i + 1}><span className="ln">{i + 1}</span>{l}</div>)}</pre>}
          {stage === "lexer" && (
            <>
              <div className="cp-tokens">
                {result.tokens.filter((x) => x.type !== "eof").map((tk, i) => (
                  <span key={i} className={`cp-tok cp-${tk.type}`} title={`${tk.type} @ ${tk.line}:${tk.col}`}>
                    <b>{tk.value}</b>
                    <small>{tk.type}</small>
                  </span>
                ))}
                {failAt === "lexer" && <span className="cp-tok cp-err">⚠ {result.error!.message}</span>}
              </div>
              <h3 className="lab-section-title">{t("compiler.otherLangs")}</h3>
              <div className="lab-grid-2">
                {LEXER_SAMPLES.map((s) => (
                  <div key={s.lang} className="cp-lang">
                    <div className="small muted">{s.lang}</div>
                    {s.code.split("\n").map((line, i) => (
                      <div key={i} className="cp-tokens compact">
                        {tokenizeLine(line, s.lang).filter((x) => x.text.trim()).map((tk, j) => (
                          <span key={j} className={`cp-tok cp-${tk.type}`}>
                            <b>{tk.text.trim()}</b>
                            <small>{tk.type}</small>
                          </span>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}
          {stage === "parser" && (tree ? <div className="cp-ast"><TreeView tree={tree} /></div> : <p className="err-text">{result.error?.message}</p>)}
          {stage === "semantic" && (
            <>
              {result.sem ? (
                <table className="lab-table">
                  <thead>
                    <tr>
                      <th>{t("lab.name")}</th>
                      <th>{t("compiler.type")}</th>
                      <th>{t("compiler.declaredAt")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.sem.symbols.map((s) => (
                      <tr key={`${s.name}${s.line}`}>
                        <td><code>{s.name}</code></td>
                        <td><span className="lab-pill">{s.type}</span></td>
                        <td>{s.line}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="lab-feedback bad">{result.error?.message}</p>
              )}
              {result.sem?.notes.map((n) => <p key={n} className="lab-pill warn">{n}</p>)}
            </>
          )}
          {stage === "ir" && <Listing lines={(result.ir ?? []).map(irText)} />}
          {stage === "optimize" && result.opt && (
            <div className="lab-grid-2">
              <div>
                <div className="small muted">{t("compiler.before", { n: result.ir!.length })}</div>
                <Listing lines={result.ir!.map(irText)} />
              </div>
              <div>
                <div className="small muted">{t("compiler.after", { n: result.opt.ir.length })}</div>
                <Listing lines={result.opt.ir.map(irText)} />
                <h3 className="lab-section-title">{t("compiler.optLog")}</h3>
                <ul className="small lab-mono cp-log">{result.opt.log.length ? result.opt.log.map((x, i) => <li key={i}>{x}</li>) : <li>—</li>}</ul>
              </div>
            </div>
          )}
          {stage === "codegen" && result.code && <Listing lines={result.code.map((x, i) => `${String(i).padStart(3, "0")}  ${instrText(x)}`)} />}
          {stage === "machine" && result.machine && (
            <>
              <pre className="cp-hex">{chunk(result.machine.bytes, 16).map((row, i) => `${(i * 16).toString(16).padStart(4, "0")}  ${row.map((b) => b.toString(16).padStart(2, "0")).join(" ")}`).join("\n")}</pre>
              <p className="small muted">{t("compiler.slots")}: {result.machine.slots.map((s, i) => `${i}=${s}`).join(", ") || "—"}</p>
            </>
          )}
          {stage === "run" && (
            result.run ? (
              <>
                <div className="console">
                  <div className="console-head small">{t("lab.output")}</div>
                  <pre>{result.run.output.join("\n") || "—"}</pre>
                </div>
                <p className="small mt">{t("compiler.steps", { n: result.run.steps })} · {Object.entries(result.run.vars).map(([k, v]) => `${k} = ${v}`).join(", ")}</p>
              </>
            ) : (
              <p className="lab-feedback bad">{result.error?.message}</p>
            )
          )}
        </div>
      </div>
    </section>
  );
}

function Listing({ lines }: { lines: string[] }) {
  return (
    <pre className="trace-code">
      {lines.map((x, i) => (
        <div key={i} className={x.endsWith(":") ? "cp-label" : undefined}>
          {x}
        </div>
      ))}
    </pre>
  );
}

function chunk<T>(a: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n));
  return out;
}
