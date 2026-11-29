// Small, deterministic graph layouts (no dependencies). Used by the knowledge graph, the
// technology galaxy and the code-architecture visualiser.

export interface LNode {
  id: string;
  x?: number;
  y?: number;
  fixed?: boolean;
}
export interface LEdge {
  from: string;
  to: string;
}

/** Seeded pseudo-random numbers so the same graph always gets the same picture. */
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

/**
 * Force-directed layout (Fruchterman–Reingold with cooling). O(n²) per iteration, fine up to
 * a few hundred nodes; bigger graphs should use `layered`.
 */
export function forceLayout(nodes: LNode[], edges: LEdge[], opts: { iterations?: number; size?: number; seed?: number } = {}) {
  const n = nodes.length;
  const size = opts.size ?? Math.max(400, Math.sqrt(n) * 140);
  const rand = rng(opts.seed ?? 7);
  const pos = nodes.map((nd) => ({ x: nd.x ?? (rand() - 0.5) * size, y: nd.y ?? (rand() - 0.5) * size, fixed: !!nd.fixed }));
  const index = new Map(nodes.map((nd, i) => [nd.id, i]));
  const links = edges.map((e) => [index.get(e.from), index.get(e.to)]).filter((l): l is [number, number] => l[0] !== undefined && l[1] !== undefined && l[0] !== l[1]);
  const k = Math.sqrt((size * size) / Math.max(1, n)) * 0.9;
  let temp = size / 8;
  const iters = opts.iterations ?? Math.min(400, 80 + n * 2);
  for (let it = 0; it < iters; it++) {
    const dx = new Float64Array(n);
    const dy = new Float64Array(n);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        let ox = pos[i].x - pos[j].x;
        let oy = pos[i].y - pos[j].y;
        let d2 = ox * ox + oy * oy;
        if (d2 < 0.01) {
          ox = rand() - 0.5;
          oy = rand() - 0.5;
          d2 = 0.01;
        }
        const f = (k * k) / d2;
        dx[i] += ox * f;
        dy[i] += oy * f;
        dx[j] -= ox * f;
        dy[j] -= oy * f;
      }
    for (const [a, b] of links) {
      const ox = pos[a].x - pos[b].x;
      const oy = pos[a].y - pos[b].y;
      const d = Math.sqrt(ox * ox + oy * oy) || 0.01;
      const f = d / k;
      dx[a] -= ox * f;
      dy[a] -= oy * f;
      dx[b] += ox * f;
      dy[b] += oy * f;
    }
    for (let i = 0; i < n; i++) {
      if (pos[i].fixed) continue;
      // gentle pull to the centre keeps disconnected parts on screen
      dx[i] -= pos[i].x * 0.02;
      dy[i] -= pos[i].y * 0.02;
      const d = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1;
      const m = Math.min(d, temp);
      pos[i].x += (dx[i] / d) * m;
      pos[i].y += (dy[i] / d) * m;
    }
    temp *= 0.985;
  }
  return new Map(nodes.map((nd, i) => [nd.id, { x: Math.round(pos[i].x), y: Math.round(pos[i].y) }]));
}

/**
 * Layered layout for directed graphs: longest-path layering (cycles are broken by DFS order),
 * then a few barycentre passes to reduce crossings.
 */
export function layered(nodes: string[], edges: LEdge[], opts: { dx?: number; dy?: number } = {}) {
  const dx = opts.dx ?? 170;
  const dy = opts.dy ?? 90;
  const out = new Map<string, string[]>(nodes.map((n) => [n, []]));
  const inc = new Map<string, string[]>(nodes.map((n) => [n, []]));
  // remove back edges
  const state = new Map<string, number>();
  const keep: LEdge[] = [];
  const adj = new Map<string, string[]>(nodes.map((n) => [n, []]));
  for (const e of edges) if (adj.has(e.from) && adj.has(e.to) && e.from !== e.to) adj.get(e.from)!.push(e.to);
  const visit = (start: string) => {
    const stack: [string, number][] = [[start, 0]];
    state.set(start, 1);
    while (stack.length) {
      const top = stack[stack.length - 1];
      const list = adj.get(top[0])!;
      if (top[1] >= list.length) {
        state.set(top[0], 2);
        stack.pop();
        continue;
      }
      const nx = list[top[1]++];
      const s = state.get(nx) ?? 0;
      if (s === 1) continue; // back edge → dropped for layering
      keep.push({ from: top[0], to: nx });
      if (s === 0) {
        state.set(nx, 1);
        stack.push([nx, 0]);
      }
    }
  };
  for (const n of nodes) if (!state.get(n)) visit(n);
  for (const e of keep) {
    out.get(e.from)!.push(e.to);
    inc.get(e.to)!.push(e.from);
  }
  // longest path from sources
  const layer = new Map<string, number>();
  const indeg = new Map(nodes.map((n) => [n, inc.get(n)!.length]));
  const queue = nodes.filter((n) => indeg.get(n) === 0);
  for (const q of queue) layer.set(q, 0);
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i];
    for (const v of out.get(u)!) {
      layer.set(v, Math.max(layer.get(v) ?? 0, (layer.get(u) ?? 0) + 1));
      indeg.set(v, indeg.get(v)! - 1);
      if (indeg.get(v) === 0) queue.push(v);
    }
  }
  const rows: string[][] = [];
  for (const n of nodes) {
    const l = layer.get(n) ?? 0;
    (rows[l] ??= []).push(n);
  }
  const order = new Map<string, number>();
  rows.forEach((r) => r.forEach((n, i) => order.set(n, i)));
  for (let pass = 0; pass < 4; pass++) {
    for (let l = 1; l < rows.length; l++) {
      const bary = (n: string) => {
        const ps = inc.get(n)!.filter((p) => layer.get(p) === l - 1);
        return ps.length ? ps.reduce((s, p) => s + order.get(p)!, 0) / ps.length : order.get(n)!;
      };
      rows[l].sort((a, b) => bary(a) - bary(b));
      rows[l].forEach((n, i) => order.set(n, i));
    }
  }
  const pos = new Map<string, { x: number; y: number }>();
  rows.forEach((r, l) => r.forEach((n, i) => pos.set(n, { x: (i - (r.length - 1) / 2) * dx, y: l * dy })));
  return pos;
}

/** Strongly connected components (Tarjan, iterative). Components with >1 node are cycles. */
export function stronglyConnected(nodes: string[], edges: LEdge[]): string[][] {
  const adj = new Map<string, string[]>(nodes.map((n) => [n, []]));
  for (const e of edges) adj.get(e.from)?.push(e.to);
  let idx = 0;
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const result: string[][] = [];
  for (const start of nodes) {
    if (index.has(start)) continue;
    const work: [string, number][] = [[start, 0]];
    while (work.length) {
      const frame = work[work.length - 1];
      const [v] = frame;
      if (frame[1] === 0) {
        index.set(v, idx);
        low.set(v, idx);
        idx++;
        stack.push(v);
        onStack.add(v);
      }
      const list = adj.get(v) ?? [];
      if (frame[1] < list.length) {
        const w = list[frame[1]++];
        if (!adj.has(w)) continue;
        if (!index.has(w)) work.push([w, 0]);
        else if (onStack.has(w)) low.set(v, Math.min(low.get(v)!, index.get(w)!));
        continue;
      }
      work.pop();
      if (work.length) {
        const parent = work[work.length - 1][0];
        low.set(parent, Math.min(low.get(parent)!, low.get(v)!));
      }
      if (low.get(v) === index.get(v)) {
        const comp: string[] = [];
        let w: string;
        do {
          w = stack.pop()!;
          onStack.delete(w);
          comp.push(w);
        } while (w !== v);
        result.push(comp);
      }
    }
  }
  return result;
}
