import { useMemo } from "react";
import type { Frame, GraphInput, TreeNode } from "./types";
import { edgeKey } from "./graphs";

// ------------------------------------------------------------------ array bars
export function Bars({ f }: { f: Frame }) {
  const a = f.arr ?? [];
  const W = 640, H = 230, pad = 24;
  const max = Math.max(1, ...a.map((v) => Math.abs(v)));
  const bw = a.length ? (W - pad * 2) / a.length : 0;
  const ptrs = Object.entries(f.pointers ?? {});
  return (
    <svg className="av-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={a.join(", ")}>
      {a.map((v, i) => {
        const h = Math.max(4, (Math.abs(v) / max) * (H - 80));
        const x = pad + i * bw;
        const mark = f.marks?.[i];
        return (
          <g key={i} className={`av-bar ${mark ?? ""}`}>
            <rect x={x + 3} y={H - 50 - h} width={Math.max(2, bw - 6)} height={h} rx={3} />
            <text x={x + bw / 2} y={H - 56 - h} textAnchor="middle" className="av-val">
              {v}
            </text>
            <text x={x + bw / 2} y={H - 34} textAnchor="middle" className="av-idx">
              {i}
            </text>
          </g>
        );
      })}
      {ptrs.map(([name, i], k) => (
        <text key={name} x={pad + i * bw + bw / 2} y={H - 18 + (k % 2) * 12} textAnchor="middle" className="av-ptr">
          ↑{name}
        </text>
      ))}
    </svg>
  );
}

// ------------------------------------------------------------------ graph
export function circleLayout(nodes: string[]) {
  const R = Math.max(110, nodes.length * 22);
  return new Map(nodes.map((id, i) => [id, { x: 320 + R * Math.cos((2 * Math.PI * i) / nodes.length - Math.PI / 2), y: R + 40 + R * Math.sin((2 * Math.PI * i) / nodes.length - Math.PI / 2) }]));
}

export function GraphView({ f, g }: { f: Frame; g: GraphInput }) {
  const pos = useMemo(() => circleLayout(g.nodes), [g.nodes]);
  const H = Math.max(...[...pos.values()].map((p) => p.y)) + 50;
  const hi = new Set(f.graph?.edges ?? []);
  return (
    <div>
      <svg className="av-svg" viewBox={`0 0 640 ${H}`} role="img" aria-label="graph">
        <defs>
          <marker id="av-arrow" viewBox="0 0 10 10" refX="24" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="av-arrowhead" />
          </marker>
        </defs>
        {g.edges.map((e, i) => {
          const a = pos.get(e.a), b = pos.get(e.b);
          if (!a || !b) return null;
          const on = hi.has(edgeKey(e.a, e.b, g.directed));
          return (
            <g key={i}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`av-edge${on ? " on" : ""}`} markerEnd={g.directed ? "url(#av-arrow)" : undefined} />
              <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4} textAnchor="middle" className="av-w">
                {e.w}
              </text>
            </g>
          );
        })}
        {g.nodes.map((id) => {
          const p = pos.get(id)!;
          const st = f.graph?.state[id] ?? "";
          const d = f.graph?.dist?.[id];
          return (
            <g key={id} className={`av-node ${st}`}>
              <circle cx={p.x} cy={p.y} r={18} />
              <text x={p.x} y={p.y + 4} textAnchor="middle">
                {id}
              </text>
              {f.graph?.dist && (
                <text x={p.x} y={p.y - 24} textAnchor="middle" className="av-dist">
                  {d === null || d === undefined ? "∞" : d}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {f.graph?.list && (
        <div className="av-list small">
          <b>{f.graph.listLabel}:</b>{" "}
          {f.graph.list.length ? f.graph.list.map((x, i) => <span key={i} className="lab-pill">{x}</span>) : <span className="muted">∅</span>}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ tree
interface Placed {
  node: TreeNode;
  x: number;
  y: number;
  parent?: { x: number; y: number };
}
export function placeTree(root: TreeNode): Placed[] {
  const out: Placed[] = [];
  let nextX = 0;
  const walk = (t: TreeNode | null, depth: number, parent?: { x: number; y: number }): number => {
    if (!t) {
      nextX += 0.6;
      return nextX - 0.6;
    }
    const kids = t.children;
    let x: number;
    const self: Placed = { node: t, x: 0, y: depth, parent };
    out.push(self);
    if (!kids.length) {
      x = nextX;
      nextX += 1;
    } else {
      const xs = kids.map((k) => walk(k, depth + 1, undefined));
      x = (xs[0] + xs[xs.length - 1]) / 2;
    }
    self.x = x;
    return x;
  };
  walk(root, 0);
  // connect parents
  const byNode = new Map(out.map((p) => [p.node, p]));
  for (const p of out) for (const k of p.node.children) if (k) byNode.get(k)!.parent = { x: p.x, y: p.y };
  return out;
}

export function TreeView({ tree }: { tree: TreeNode | null | undefined }) {
  if (!tree) return <p className="muted small av-empty">∅</p>;
  const placed = placeTree(tree);
  const maxX = Math.max(1, ...placed.map((p) => p.x));
  const maxY = Math.max(0, ...placed.map((p) => p.y));
  const sx = 62, sy = 64;
  const W = Math.max(640, (maxX + 1) * sx + 40);
  const H = (maxY + 1) * sy + 30;
  const X = (x: number) => 30 + x * sx + (W - 60 - maxX * sx) / 2;
  const Y = (y: number) => 30 + y * sy;
  return (
    <svg className="av-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="tree">
      {placed.map((p) => p.parent && <line key={`e${p.node.id}`} x1={X(p.parent.x)} y1={Y(p.parent.y)} x2={X(p.x)} y2={Y(p.y)} className="av-edge" />)}
      {placed.map((p) => {
        const w = Math.max(30, p.node.label.length * 7.5 + 12);
        return (
          <g key={p.node.id} className={`av-node ${p.node.mark ?? ""}`}>
            <rect x={X(p.x) - w / 2} y={Y(p.y) - 14} width={w} height={28} rx={14} />
            <text x={X(p.x)} y={Y(p.y) + 4} textAnchor="middle">
              {p.node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// ------------------------------------------------------------------ cells (stack / queue / list)
export function Cells({ f }: { f: Frame }) {
  const c = f.cells ?? [];
  const kind = f.cellsKind;
  if (kind === "stack")
    return (
      <div className="av-stack" aria-label="stack">
        <span className="small muted">top ↓</span>
        {[...c].reverse().map((x) => (
          <div key={x.id} className={`av-cell ${x.mark ?? ""}`}>
            {x.label}
          </div>
        ))}
        {!c.length && <div className="av-cell empty">∅</div>}
      </div>
    );
  return (
    <div className={`av-row ${kind ?? ""}`} aria-label={kind}>
      {kind === "list" && <span className="small muted">head →</span>}
      {kind === "queue" && <span className="small muted">front →</span>}
      {c.map((x, i) => (
        <span key={x.id} className="av-row-item">
          <span className={`av-cell ${x.mark ?? ""}`}>{x.label}</span>
          {kind === "list" && <span className="av-link">{i < c.length - 1 ? "→" : "→ null"}</span>}
        </span>
      ))}
      {!c.length && <span className="av-cell empty">{kind === "list" ? "null" : "∅"}</span>}
      {kind === "queue" && c.length > 0 && <span className="small muted">← back</span>}
    </div>
  );
}

export function Buckets({ f }: { f: Frame }) {
  return (
    <div className="av-buckets">
      {(f.buckets ?? []).map((b, i) => (
        <div key={i} className="av-bucket">
          {b.map((x, j) => (
            <span key={j} className={`av-cell ${j === 0 ? "idx" : ""} ${x.mark ?? ""}`}>
              {x.key}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

export function DPTable({ f }: { f: Frame }) {
  const t = f.table!;
  const hi = new Set((t.hi ?? []).map(([r, c]) => `${r},${c}`));
  const done = new Set((t.done ?? []).map(([r, c]) => `${r},${c}`));
  return (
    <div className="lab-scroll">
      <table className="av-table">
        <thead>
          <tr>
            <th />
            {t.cols.map((c, i) => (
              <th key={i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.cells.map((row, r) => (
            <tr key={r}>
              <th>{t.rows[r]}</th>
              {row.map((v, c) => (
                <td key={c} className={hi.has(`${r},${c}`) ? "hi" : done.has(`${r},${c}`) ? "from" : ""}>
                  {v ?? ""}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Board({ f }: { f: Frame }) {
  const b = f.board!;
  return (
    <div className="av-board" style={{ gridTemplateColumns: `repeat(${b.n}, 1fr)` }} role="grid" aria-label={`${b.n}×${b.n}`}>
      {Array.from({ length: b.n * b.n }, (_, k) => {
        const r = Math.floor(k / b.n), c = k % b.n;
        const queen = b.queens[r] === c;
        const isTry = b.try && b.try[0] === r && b.try[1] === c;
        const isBad = b.bad && b.bad[0] === r && b.bad[1] === c;
        return (
          <div key={k} role="gridcell" className={`av-sq ${(r + c) % 2 ? "dark" : ""} ${isTry ? "try" : ""} ${isBad ? "bad" : ""}`}>
            {queen ? "♛" : isBad ? "✕" : ""}
          </div>
        );
      })}
    </div>
  );
}
