import { useState } from "react";
import { useContent } from "../../content/useContent";
import { Rich } from "../../ui/CodeBlock";
import { tokenizeLine } from "../../ui/highlight";
import type { CodeLang } from "../../content/types";
import type { Animation, Diagram, Frame } from "./engine";

/** Code with syntax colours, optional caret and highlighted ranges. */
export function CodeView({ f, lang }: { f: Frame; lang?: string }) {
  const lines = (f.code ?? "").split("\n");
  return (
    <pre className="an-code" aria-live="polite">
      {lines.map((line, i) => {
        const marks = (f.marks ?? []).filter((m) => m.line === i);
        const whole = marks.find((m) => m.from === undefined);
        const part = marks.find((m) => m.from !== undefined);
        return (
          <div key={i} className={`an-line ${whole ? `an-${whole.kind}` : ""}`}>
            <span className="ln">{i + 1}</span>
            {part ? (
              <>
                <Tokens text={line.slice(0, part.from)} lang={lang} />
                <mark className={`an-mark an-${part.kind}`}>{line.slice(part.from, part.to)}</mark>
                <Tokens text={line.slice(part.to)} lang={lang} />
              </>
            ) : (
              <Tokens text={line} lang={lang} />
            )}
            {f.caret && i === lines.length - 1 && <span className="an-caret" aria-hidden="true" />}
          </div>
        );
      })}
      {f.errorText && <div className="an-error-box">{f.errorText}</div>}
    </pre>
  );
}

function Tokens({ text, lang }: { text: string; lang?: string }) {
  if (!lang) return <>{text}</>;
  return (
    <>
      {tokenizeLine(text, lang as CodeLang).map((t, i) => (
        <span key={i} className={t.type === "text" ? undefined : `tk-${t.type}`}>
          {t.text}
        </span>
      ))}
    </>
  );
}

export function TerminalView({ f }: { f: Frame }) {
  const lines = f.term ?? [];
  return (
    <div className="an-term" role="log" aria-live="polite">
      <div className="an-term-bar">
        <i />
        <i />
        <i />
        <span>bash — ~/projects</span>
      </div>
      <pre>
        {lines.map((l, i) => (
          <div key={i} className={`an-term-${l.kind}`}>
            {l.kind === "cmd" ? <span className="an-prompt">$ </span> : null}
            {l.text}
            {i === lines.length - 1 && l.kind === "cmd" && <span className="an-caret" aria-hidden="true" />}
          </div>
        ))}
        {!lines.length && (
          <div>
            <span className="an-prompt">$ </span>
            <span className="an-caret" aria-hidden="true" />
          </div>
        )}
      </pre>
    </div>
  );
}

export function DiagramView({ d, f }: { d: Diagram; f: Frame }) {
  const { tx } = useContent();
  const [info, setInfo] = useState<string | null>(null);
  const pos = new Map(d.nodes.map((n) => [n.id, n]));
  const active = new Set(f.active ?? []);
  const p = f.packet;
  const sel = d.nodes.find((n) => n.id === info);
  return (
    <div className="an-diagram holo">
      <svg viewBox={`0 0 ${d.w} ${d.h}`} role="img" aria-label="diagram">
        <defs>
          <marker id="an-arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#4a6688" />
          </marker>
        </defs>
        {d.edges.map((e, i) => {
          const a = pos.get(e.from)!, b = pos.get(e.to)!;
          const on = p && ((p.from === e.from && p.to === e.to) || (p.from === e.to && p.to === e.from));
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
          const pad = 46;
          return (
            <g key={i}>
              <line x1={a.x + (dx / len) * pad} y1={a.y + (dy / len) * 22} x2={b.x - (dx / len) * pad} y2={b.y - (dy / len) * 22} className={`holo-edge${on ? " on holo-flow" : ""}`} markerEnd="url(#an-arrow)" />
              {e.label && (
                <text x={(a.x + b.x) / 2 + 6} y={(a.y + b.y) / 2 - 6} className="holo-dim" fontSize="11">
                  {e.label}
                </text>
              )}
            </g>
          );
        })}
        {d.nodes.map((n) => {
          const on = active.has(n.id);
          const w = Math.max(90, n.label.length * 7.6 + 24);
          return (
            <g key={n.id} className="g-node" data-node tabIndex={0} role="button" aria-label={n.label} onClick={() => setInfo(n.id)} onKeyDown={(e) => e.key === "Enter" && setInfo(n.id)}>
              {n.shape === "db" ? (
                <>
                  <rect x={n.x - w / 2} y={n.y - 22} width={w} height={44} rx={14} className={`holo-node${on ? " on" : ""}`} />
                  <ellipse cx={n.x} cy={n.y - 16} rx={w / 2 - 4} ry={6} className={`holo-node${on ? " on" : ""}`} />
                </>
              ) : n.shape === "diamond" ? (
                <polygon points={`${n.x},${n.y - 30} ${n.x + w / 2 + 10},${n.y} ${n.x},${n.y + 30} ${n.x - w / 2 - 10},${n.y}`} className={`holo-node${on ? " on" : ""}`} />
              ) : (
                <rect x={n.x - w / 2} y={n.y - 20} width={w} height={40} rx={n.shape === "round" ? 20 : 8} className={`holo-node${on ? " on" : ""}`} />
              )}
              <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="12.5" fontFamily="var(--code-font)">
                {n.label}
              </text>
            </g>
          );
        })}
        {p && (() => {
          const a = pos.get(p.from)!, b = pos.get(p.to)!;
          const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
          const w = Math.max(40, p.label.length * 6.6 + 16);
          return (
            <g className="an-packet" key={`${p.from}-${p.to}-${p.label}`}>
              <rect x={x - w / 2} y={y - 12} width={w} height={22} rx={11} className={p.back ? "an-packet-back" : "an-packet-go"} />
              <text x={x} y={y + 3} textAnchor="middle" fontSize="11" fontFamily="var(--code-font)">
                {p.label}
              </text>
            </g>
          );
        })()}
      </svg>
      {sel && (
        <p className="an-info small">
          <b>{sel.label}:</b> <Rich text={tx(sel.info)} />
        </p>
      )}
      {f.log && f.log.length > 0 && (
        <ol className="an-log small">
          {f.log.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function StackView({ f }: { f: Frame }) {
  const s = f.stack ?? [];
  return (
    <div className="an-stack" aria-label="call stack">
      <div className="small muted">call stack (top ↓)</div>
      {[...s].reverse().map((fr, i) => (
        <div key={`${fr.fn}-${s.length - i}`} className={`an-frame${i === 0 ? " top" : ""}`}>
          <b>{fr.fn}</b>
          <span className="lab-mono small">{fr.args}</span>
          {fr.ret && <span className="lab-pill ok">return {fr.ret}</span>}
        </div>
      ))}
    </div>
  );
}

export function GitView({ f }: { f: Frame }) {
  const g = f.git!;
  const branches = ["main", "feature"];
  const lane = (b: string) => Math.max(0, branches.indexOf(b));
  const x = (i: number) => 60 + i * 90;
  const y = (b: string) => 60 + lane(b) * 80;
  const idx = new Map(g.commits.map((c, i) => [c.id, i]));
  return (
    <svg className="an-git" viewBox={`0 0 ${Math.max(640, x(g.commits.length) + 40)} 220`} role="img" aria-label="git graph">
      {g.commits.flatMap((c) =>
        c.parents.map((p) => {
          const pc = g.commits[idx.get(p)!];
          return <line key={`${c.id}-${p}`} x1={x(idx.get(p)!)} y1={y(pc.branch)} x2={x(idx.get(c.id)!)} y2={y(c.branch)} className="an-git-edge" />;
        }),
      )}
      {g.commits.map((c, i) => (
        <g key={c.id}>
          <circle cx={x(i)} cy={y(c.branch)} r={14} className={`an-git-c lane-${lane(c.branch)}`} />
          <text x={x(i)} y={y(c.branch) + 4} textAnchor="middle" fontSize="10" className="an-git-id">
            {c.id}
          </text>
          <text x={x(i)} y={y(c.branch) + 32} textAnchor="middle" fontSize="10" className="an-git-msg">
            {c.msg}
          </text>
        </g>
      ))}
      {Object.entries(g.heads).map(([b, id]) => {
        const i = idx.get(id)!;
        const c = g.commits[i];
        const isHead = g.head === b;
        return (
          <g key={b}>
            <rect x={x(i) - 34} y={y(c.branch) - 46 - (b === "feature" && c.branch === "main" ? 22 : 0)} width={68} height={20} rx={10} className={`an-git-ref${isHead ? " head" : ""}`} />
            <text x={x(i)} y={y(c.branch) - 32 - (b === "feature" && c.branch === "main" ? 22 : 0)} textAnchor="middle" fontSize="11">
              {isHead ? `HEAD→${b}` : b}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function BuildView({ f }: { f: Frame }) {
  return (
    <div className="an-build">
      {(f.stages ?? []).map((s) => (
        <div key={s.name} className={`an-stage ${s.state}`}>
          <span className="an-stage-icon" aria-hidden="true">
            {s.state === "ok" ? "✓" : s.state === "fail" ? "✕" : s.state === "run" ? "⟳" : "•"}
          </span>
          <span className="an-stage-name">{s.name}</span>
          <span className="an-stage-bar">
            <span style={{ width: `${s.pct}%` }} />
          </span>
          <span className="small muted lab-mono">{s.detail}</span>
        </div>
      ))}
    </div>
  );
}

export function AnimationStage({ a, f }: { a: Animation; f: Frame }) {
  switch (a.kind) {
    case "typing":
    case "highlight":
    case "error":
      return <CodeView f={f} lang={a.lang} />;
    case "terminal":
      return <TerminalView f={f} />;
    case "calls":
      return (
        <div className="lab-grid-2">
          <CodeView f={f} lang={a.lang} />
          <StackView f={f} />
        </div>
      );
    case "git":
      return <GitView f={f} />;
    case "build":
      return <BuildView f={f} />;
    default:
      return a.diagram ? <DiagramView d={a.diagram} f={f} /> : null;
  }
}
