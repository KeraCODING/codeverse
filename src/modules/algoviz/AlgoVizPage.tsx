import { useMemo, useState } from "react";
import { useRouteParams } from "../../app/router";
import { useI18n } from "../../core/i18n/i18n";
import { useContent } from "../../content/useContent";
import { Rich } from "../../ui/CodeBlock";
import { PlayerBar } from "../../ui/player/PlayerBar";
import { useStepPlayer } from "../../ui/player/useStepPlayer";
import { ALGORITHMS, CATEGORIES, defaultInput, findAlgorithm } from "./index";
import { graphToText, parseGraph } from "./graphs";
import type { AlgoInput, Algorithm, Frame } from "./types";
import { Bars, Board, Buckets, Cells, DPTable, GraphView, TreeView } from "./views";
import { useActivity } from "../../core/activity/activity";
import "./algoviz.css";

export default function AlgoVizPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [id] = useRouteParams();
  const algo = findAlgorithm(id);
  if (algo) return <AlgoView key={algo.id} algo={algo} />;
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.algoviz.title")}</h1>
        <p className="muted">{t("algoviz.intro")}</p>
      </header>
      {CATEGORIES.map((c) => (
        <section key={c} className="section">
          <h2 className="group-title">{t(`algoviz.cat.${c}`)}</h2>
          <ul className="tile-grid">
            {ALGORITHMS.filter((a) => a.category === c).map((a) => (
              <li key={a.id}>
                <a className="tile" href={`#/algoviz/${a.id}`}>
                  <span className="tile-title">{tx(a.title)}</span>
                  <span className="tile-desc">{tx(a.summary)}</span>
                  <span className="small muted">
                    {t("lab.time")}: {a.complexity.avg} · {t("lab.space")}: {a.complexity.space}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

function AlgoView({ algo }: { algo: Algorithm }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const [input, setInput] = useState<AlgoInput>(() => defaultInput(algo));
  const frames = useMemo(() => algo.run(input), [algo, input]);
  const p = useStepPlayer(frames.length, 650);
  const f = frames[p.index] ?? frames[0];
  useActivity("algoviz", algo.id, tx(algo.title));

  return (
    <section className="page av" aria-labelledby="page-title">
      <nav className="crumbs" aria-label={t("content.breadcrumb")}>
        <a href="#/algoviz">{t("module.algoviz.title")}</a> <span aria-hidden="true">/</span> <span>{tx(algo.title)}</span>
      </nav>
      <header className="page-head">
        <h1 id="page-title">{tx(algo.title)}</h1>
        <p className="muted">
          <Rich text={tx(algo.summary)} />
        </p>
      </header>

      <InputEditor algo={algo} input={input} onApply={setInput} />

      <div className="lab-grid">
        <div className="card av-stage">
          <Visual f={f} input={input} />
          <PlayerBar p={p} />
          <p className="lab-explain" aria-live="polite">
            <Rich text={tx(f.note)} />
          </p>
          <div className="lab-stat-row">
            <div className="lab-stat">
              <b>{f.cmp ?? 0}</b>
              <span>{t("algoviz.comparisons")}</span>
            </div>
            <div className="lab-stat">
              <b>{f.ops ?? 0}</b>
              <span>{t("algoviz.operations")}</span>
            </div>
            <div className="lab-stat">
              <b>{algo.complexity.best}</b>
              <span>{t("algoviz.best")}</span>
            </div>
            <div className="lab-stat">
              <b>{algo.complexity.avg}</b>
              <span>{t("algoviz.avg")}</span>
            </div>
            <div className="lab-stat">
              <b>{algo.complexity.worst}</b>
              <span>{t("algoviz.worst")}</span>
            </div>
            <div className="lab-stat">
              <b>{algo.complexity.space}</b>
              <span>{t("lab.space")}</span>
            </div>
          </div>
          <Legend />
        </div>
        <div className="card">
          <h2 className="lab-section-title">{t("lab.code")}</h2>
          <pre className="trace-code" aria-label={t("lab.code")}>
            {algo.code.map((line, i) => (
              <div key={i} data-active={i === f.line}>
                <span className="ln">{i + 1}</span>
                {line}
              </div>
            ))}
          </pre>
          <h2 className="lab-section-title">{t("algoviz.variables")}</h2>
          {f.vars && Object.keys(f.vars).length ? (
            <table className="lab-table">
              <tbody>
                {Object.entries(f.vars).map(([k, v]) => (
                  <tr key={k}>
                    <th>
                      <code>{k}</code>
                    </th>
                    <td>
                      <code>{v === null ? "null" : String(v)}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="small muted">—</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Visual({ f, input }: { f: Frame; input: AlgoInput }) {
  return (
    <div className="av-visual">
      {f.board && <Board f={f} />}
      {f.table && <DPTable f={f} />}
      {f.graph && <GraphView f={f} g={input.graph} />}
      {f.tree !== undefined && <TreeView tree={f.tree} />}
      {f.arr && !f.graph && <Bars f={f} />}
      {f.cells && <Cells f={f} />}
      {f.buckets && <Buckets f={f} />}
    </div>
  );
}

function Legend() {
  const { t } = useI18n();
  const items = ["compare", "swap", "sorted", "pivot", "found"] as const;
  return (
    <div className="av-legend small" aria-label={t("algoviz.legend")}>
      {items.map((m) => (
        <span key={m}>
          <i className={`av-swatch ${m}`} /> {t(`algoviz.mark.${m}`)}
        </span>
      ))}
    </div>
  );
}

const randomArray = (len = 8) => Array.from({ length: len }, () => 1 + Math.floor(Math.random() * 99));

function InputEditor({ algo, input, onApply }: { algo: Algorithm; input: AlgoInput; onApply: (i: AlgoInput) => void }) {
  const { t } = useI18n();
  const [arr, setArr] = useState(input.array.join(", "));
  const [target, setTarget] = useState(String(input.target));
  const [ops, setOps] = useState(input.ops);
  const [num, setNum] = useState(String(input.n));
  const [s1, setS1] = useState(input.strings[0]);
  const [s2, setS2] = useState(input.strings[1]);
  const [graphText, setGraphText] = useState(graphToText(input.graph));
  const [directed, setDirected] = useState(input.graph.directed);
  const [start, setStart] = useState(input.graph.start);
  const [error, setError] = useState("");

  const apply = () => {
    setError("");
    const next: AlgoInput = { ...input };
    if (algo.input === "array" || algo.input === "search") {
      const vals = arr.split(/[\s,;]+/).filter(Boolean).map(Number);
      if (!vals.length || vals.length > 16 || vals.some((v) => !Number.isInteger(v) || v < 0 || v > 999)) return setError(t("algoviz.badArray"));
      next.array = vals;
      if (algo.input === "search") {
        const tg = Number(target);
        if (!Number.isInteger(tg)) return setError(t("algoviz.badTarget"));
        next.target = tg;
      }
    }
    if (algo.input === "ops") next.ops = ops.slice(0, 400);
    if (algo.input === "number") {
      const v = Number(num);
      if (!Number.isFinite(v)) return setError(t("algoviz.badNumber"));
      next.n = v;
    }
    if (algo.input === "strings") next.strings = [s1.slice(0, 9) || "A", s2.slice(0, 9) || "B"];
    if (algo.input === "graph") {
      const g = parseGraph(graphText, directed, start);
      if (typeof g === "string") return setError(t("algoviz.badGraph", { part: g }));
      next.graph = g;
      setStart(g.start);
    }
    onApply(next);
  };

  if (algo.input === "none") return null;
  return (
    <form
      className="card av-input"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <div className="lab-toolbar">
        {(algo.input === "array" || algo.input === "search") && (
          <>
            <label className="small">
              {t("algoviz.values")}{" "}
              <input className="lab-input" value={arr} onChange={(e) => setArr(e.target.value)} size={34} />
            </label>
            <button type="button" className="btn" onClick={() => setArr(randomArray(8 + Math.floor(Math.random() * 5)).join(", "))}>
              🎲 {t("algoviz.random")}
            </button>
            {algo.input === "search" && (
              <label className="small">
                {t("algoviz.target")} <input className="lab-input" value={target} onChange={(e) => setTarget(e.target.value)} size={5} />
              </label>
            )}
          </>
        )}
        {algo.input === "ops" && (
          <label className="small av-grow">
            {t("algoviz.ops")} <input className="lab-input" value={ops} onChange={(e) => setOps(e.target.value)} style={{ width: "100%" }} />
          </label>
        )}
        {algo.input === "number" && (
          <label className="small">
            n = <input className="lab-input" type="number" value={num} onChange={(e) => setNum(e.target.value)} style={{ width: 70 }} />
          </label>
        )}
        {algo.input === "strings" && (
          <>
            <label className="small">
              A <input className="lab-input" value={s1} maxLength={9} onChange={(e) => setS1(e.target.value.toUpperCase())} size={10} />
            </label>
            <label className="small">
              B <input className="lab-input" value={s2} maxLength={9} onChange={(e) => setS2(e.target.value.toUpperCase())} size={10} />
            </label>
          </>
        )}
        {algo.input === "graph" && (
          <>
            <label className="small av-grow">
              {t("algoviz.edges")} <input className="lab-input" value={graphText} onChange={(e) => setGraphText(e.target.value)} style={{ width: "100%" }} />
            </label>
            <label className="small">
              {t("algoviz.start")} <input className="lab-input" value={start} onChange={(e) => setStart(e.target.value)} size={3} />
            </label>
            <label className="small">
              <input type="checkbox" checked={directed} onChange={(e) => setDirected(e.target.checked)} /> {t("algoviz.directed")}
            </label>
          </>
        )}
        <button type="submit" className="btn primary">
          {t("algoviz.apply")}
        </button>
      </div>
      {algo.input === "ops" && <p className="small muted">{t(`algoviz.opsHelp.${algo.id}`)}</p>}
      {algo.input === "graph" && <p className="small muted">{t("algoviz.graphHelp")}</p>}
      {error && (
        <p className="err-text small" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
