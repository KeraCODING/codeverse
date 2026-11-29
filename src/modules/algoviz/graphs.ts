import type { Algorithm, Frame, GraphInput } from "./types";
import { n, Rec } from "./rec";

export const DEFAULT_GRAPH: GraphInput = {
  nodes: ["A", "B", "C", "D", "E", "F"],
  edges: [
    { a: "A", b: "B", w: 4 },
    { a: "A", b: "C", w: 2 },
    { a: "B", b: "C", w: 1 },
    { a: "B", b: "D", w: 5 },
    { a: "C", b: "D", w: 8 },
    { a: "C", b: "E", w: 10 },
    { a: "D", b: "E", w: 2 },
    { a: "D", b: "F", w: 6 },
    { a: "E", b: "F", w: 3 },
  ],
  directed: false,
  start: "A",
};

export const edgeKey = (a: string, b: string, directed: boolean) => (directed || a < b ? `${a}-${b}` : `${b}-${a}`);

/** Adjacency list with neighbours in alphabetical order (so runs are reproducible). */
export function adjacency(g: GraphInput): Map<string, { to: string; w: number }[]> {
  const adj = new Map<string, { to: string; w: number }[]>(g.nodes.map((x) => [x, []]));
  for (const e of g.edges) {
    if (!adj.has(e.a) || !adj.has(e.b)) continue;
    adj.get(e.a)!.push({ to: e.b, w: e.w });
    if (!g.directed) adj.get(e.b)!.push({ to: e.a, w: e.w });
  }
  for (const list of adj.values()) list.sort((x, y) => (x.to < y.to ? -1 : 1));
  return adj;
}

/** Parses "A-B:4, B-C" (weights default to 1). Unknown node names are added automatically. */
export function parseGraph(text: string, directed: boolean, start: string): GraphInput | string {
  const nodes = new Set<string>();
  const edges: GraphInput["edges"] = [];
  for (const raw of text.split(/[,\n;]+/)) {
    const part = raw.trim();
    if (!part) continue;
    const m = /^([A-Za-z0-9_]{1,6})\s*(?:-|->|—)\s*([A-Za-z0-9_]{1,6})\s*(?::\s*(-?\d+(?:\.\d+)?))?$/.exec(part);
    if (!m) return part;
    const w = m[3] === undefined ? 1 : Number(m[3]);
    if (w < 0) return part;
    nodes.add(m[1]);
    nodes.add(m[2]);
    edges.push({ a: m[1], b: m[2], w });
  }
  if (nodes.size === 0) return text;
  if (nodes.size > 26) return text;
  const list = [...nodes].sort();
  return { nodes: list, edges, directed, start: nodes.has(start) ? start : list[0] };
}

export const graphToText = (g: GraphInput) => g.edges.map((e) => `${e.a}-${e.b}:${e.w}`).join(", ");

type State = NonNullable<Frame["graph"]>["state"];

export const bfs: Algorithm = {
  id: "bfs",
  category: "graphs",
  title: n("Enə görə axtarış (BFS)", "Breadth-First Search (BFS)", "Genişlik Öncelikli Arama (BFS)", "Поиск в ширину (BFS)"),
  summary: n("Başlanğıcdan dalğa kimi yayılır: əvvəl bütün qonşular, sonra onların qonşuları. Növbə (queue) istifadə edir; çəkisiz qrafda ən qısa yolu tapır.", "Spreads from the start like a wave: first all neighbours, then theirs. Uses a queue; finds shortest paths in unweighted graphs."),
  input: "graph",
  code: [
    "function bfs(graph, start) {",
    "  const visited = new Set([start]);",
    "  const queue = [start];",
    "  while (queue.length) {",
    "    const node = queue.shift();",
    "    visit(node);",
    "    for (const next of graph[node]) {",
    "      if (!visited.has(next)) {",
    "        visited.add(next);",
    "        queue.push(next);",
    "      }",
    "    }",
    "  }",
    "}",
  ],
  complexity: { best: "O(V + E)", avg: "O(V + E)", worst: "O(V + E)", space: "O(V)" },
  run({ graph }) {
    const adj = adjacency(graph);
    const r = new Rec();
    const state: State = {};
    const order: string[] = [];
    const visited = new Set([graph.start]);
    const queue = [graph.start];
    state[graph.start] = "frontier";
    const snap = (line: number, note: ReturnType<typeof n>, edges: string[] = [], vars: Frame["vars"] = {}) =>
      r.push({ line, note, vars: { ...vars, order: order.join(" → ") || "—" }, graph: { state: { ...state }, edges, list: [...queue], listLabel: "queue" } });
    snap(2, n(`${graph.start} növbəyə qoyulur.`, `${graph.start} goes into the queue.`));
    while (queue.length) {
      const node = queue.shift()!;
      state[node] = "current";
      order.push(node);
      r.ops++;
      snap(4, n(`Növbədən ${node} çıxır və ziyarət olunur.`, `${node} leaves the queue and is visited.`), [], { node });
      for (const { to } of adj.get(node)!) {
        r.cmp++;
        const ek = edgeKey(node, to, graph.directed);
        if (!visited.has(to)) {
          visited.add(to);
          queue.push(to);
          state[to] = "frontier";
          snap(9, n(`${to} hələ görülməyib → növbənin sonuna.`, `${to} not seen yet → add to the back of the queue.`), [ek], { node, next: to });
        } else snap(7, n(`${to} artıq görülüb.`, `${to} was already seen.`), [ek], { node, next: to });
      }
      state[node] = "visited";
    }
    snap(13, n(`Bitdi. Ziyarət sırası: ${order.join(" → ")}.`, `Done. Visit order: ${order.join(" → ")}.`));
    return r.frames;
  },
};

export const dfs: Algorithm = {
  id: "dfs",
  category: "graphs",
  title: n("Dərinə görə axtarış (DFS)", "Depth-First Search (DFS)", "Derinlik Öncelikli Arama (DFS)", "Поиск в глубину (DFS)"),
  summary: n("Bir yol ilə mümkün qədər dərinə gedir, çıxılmaza dirənəndə geri qayıdır. Rekursiya (və ya stek) istifadə edir.", "Goes as deep as possible along one path and backtracks at dead ends. Uses recursion (or a stack)."),
  input: "graph",
  code: [
    "function dfs(graph, node, visited = new Set()) {",
    "  visited.add(node);",
    "  visit(node);",
    "  for (const next of graph[node]) {",
    "    if (!visited.has(next)) dfs(graph, next, visited);",
    "  }",
    "}",
  ],
  complexity: { best: "O(V + E)", avg: "O(V + E)", worst: "O(V + E)", space: "O(V)" },
  run({ graph }) {
    const adj = adjacency(graph);
    const r = new Rec();
    const state: State = {};
    const order: string[] = [];
    const stack: string[] = [];
    const visited = new Set<string>();
    const snap = (line: number, note: ReturnType<typeof n>, edges: string[] = [], vars: Frame["vars"] = {}) =>
      r.push({ line, note, vars: { ...vars, order: order.join(" → ") || "—" }, graph: { state: { ...state }, edges, list: [...stack].reverse(), listLabel: "call stack" } });
    const go = (node: string) => {
      stack.push(`dfs(${node})`);
      visited.add(node);
      order.push(node);
      state[node] = "current";
      r.ops++;
      snap(2, n(`${node} ziyarət olunur.`, `Visit ${node}.`), [], { node });
      for (const { to } of adj.get(node)!) {
        r.cmp++;
        const ek = edgeKey(node, to, graph.directed);
        if (!visited.has(to)) {
          state[node] = "frontier";
          snap(4, n(`${to} görülməyib → dərinə gedirik.`, `${to} not seen → go deeper.`), [ek], { node, next: to });
          go(to);
          state[node] = "current";
          snap(3, n(`${node}-ə qayıtdıq.`, `Back at ${node}.`), [], { node });
        } else snap(4, n(`${to} artıq görülüb.`, `${to} was already seen.`), [ek], { node, next: to });
      }
      state[node] = "visited";
      stack.pop();
      snap(6, n(`${node} bitdi — geri qayıdırıq.`, `${node} is finished — backtrack.`), [], { node });
    };
    go(graph.start);
    snap(6, n(`Bitdi. Ziyarət sırası: ${order.join(" → ")}.`, `Done. Visit order: ${order.join(" → ")}.`));
    return r.frames;
  },
};

export const dijkstra: Algorithm = {
  id: "dijkstra",
  category: "graphs",
  title: n("Deykstra alqoritmi", "Dijkstra's Algorithm", "Dijkstra Algoritması", "Алгоритм Дейкстры"),
  summary: n("Çəkili qrafda başlanğıcdan hər düyünə ən qısa məsafəni tapır: hər dəfə ən yaxın bitməmiş düyünü seçib qonşularını yeniləyir. Mənfi çəkilərlə işləmir.", "Finds the shortest distance from the start to every node of a weighted graph: always pick the closest unfinished node and relax its neighbours. Does not work with negative weights."),
  input: "graph",
  code: [
    "function dijkstra(graph, start) {",
    "  const dist = {}; for (const v in graph) dist[v] = Infinity;",
    "  dist[start] = 0;",
    "  const done = new Set();",
    "  while (done.size < Object.keys(graph).length) {",
    "    const u = closestNotDone(dist, done);",
    "    if (dist[u] === Infinity) break;",
    "    done.add(u);",
    "    for (const [v, w] of graph[u]) {",
    "      if (dist[u] + w < dist[v]) dist[v] = dist[u] + w;",
    "    }",
    "  }",
    "  return dist;",
    "}",
  ],
  complexity: { best: "O(V²)", avg: "O((V + E) log V)*", worst: "O(V²)", space: "O(V)" },
  run({ graph }) {
    const adj = adjacency(graph);
    const r = new Rec();
    const dist: Record<string, number> = Object.fromEntries(graph.nodes.map((x) => [x, Infinity]));
    const prev: Record<string, string | null> = Object.fromEntries(graph.nodes.map((x) => [x, null]));
    const state: State = {};
    const done = new Set<string>();
    const tree = () => graph.nodes.filter((v) => prev[v]).map((v) => edgeKey(prev[v]!, v, graph.directed));
    const shown = () => Object.fromEntries(graph.nodes.map((x) => [x, Number.isFinite(dist[x]) ? dist[x] : null]));
    const snap = (line: number, note: ReturnType<typeof n>, extra: string[] = [], vars: Frame["vars"] = {}) =>
      r.push({ line, note, vars, graph: { state: { ...state }, edges: [...tree(), ...extra], dist: shown() } });
    dist[graph.start] = 0;
    snap(2, n(`dist[${graph.start}] = 0, qalanları ∞.`, `dist[${graph.start}] = 0, all others ∞.`));
    while (done.size < graph.nodes.length) {
      let u: string | null = null;
      for (const v of graph.nodes) if (!done.has(v) && (u === null || dist[v] < dist[u])) u = v;
      if (u === null || !Number.isFinite(dist[u])) {
        snap(6, n("Qalan düyünlərə yol yoxdur.", "The remaining nodes are unreachable."));
        break;
      }
      done.add(u);
      state[u] = "current";
      r.ops++;
      snap(7, n(`Ən yaxın bitməmiş düyün: ${u} (${dist[u]}). Onun məsafəsi artıq dəqiqdir.`, `Closest unfinished node: ${u} (${dist[u]}). Its distance is now final.`), [], { u, "dist[u]": dist[u] });
      for (const { to, w } of adj.get(u)!) {
        if (done.has(to)) continue;
        r.cmp++;
        const ek = edgeKey(u, to, graph.directed);
        const cand = dist[u] + w;
        if (cand < dist[to]) {
          const old = dist[to];
          dist[to] = cand;
          prev[to] = u;
          state[to] = "frontier";
          snap(9, n(`${u}→${to}: ${dist[u]} + ${w} = ${cand} < ${Number.isFinite(old) ? old : "∞"} → yenilə.`, `${u}→${to}: ${dist[u]} + ${w} = ${cand} < ${Number.isFinite(old) ? old : "∞"} → update.`), [ek], { u, v: to, w });
        } else snap(9, n(`${u}→${to}: ${cand} ≥ ${dist[to]} — dəyişmir.`, `${u}→${to}: ${cand} ≥ ${dist[to]} — no change.`), [ek], { u, v: to, w });
      }
      state[u] = "done";
    }
    snap(12, n("Bitdi. Yaşıl xətlər ən qısa yollar ağacıdır.", "Done. The highlighted edges form the shortest-path tree."));
    return r.frames;
  },
};

export const GRAPHS = [bfs, dfs, dijkstra];
