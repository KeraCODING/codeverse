import type { L } from "../../content/types";

export type Mark = "compare" | "swap" | "sorted" | "pivot" | "found" | "range" | "min" | "write" | "gone";

/** One picture in an algorithm's animation. Every field except `line` and `note` is optional. */
export interface Frame {
  line: number; // 0-based line in the algorithm's code listing
  note: L;
  vars?: Record<string, string | number | boolean | null>;
  cmp?: number; // comparisons so far
  ops?: number; // writes / swaps / visits so far
  // array view
  arr?: number[];
  marks?: Record<number, Mark>;
  pointers?: Record<string, number>; // e.g. { lo: 0, hi: 7, mid: 3 }
  // graph view
  graph?: { state: Record<string, "visited" | "frontier" | "current" | "done">; edges?: string[]; dist?: Record<string, number | null>; list?: string[]; listLabel?: string };
  // tree view (BST, heap, recursion tree, trie)
  tree?: TreeNode | null;
  treeHi?: string[];
  // linear structures (stack, queue, linked list)
  cells?: { id: string; label: string; mark?: Mark }[];
  cellsKind?: "stack" | "queue" | "list";
  // hash table
  buckets?: { key: string; mark?: Mark }[][];
  // DP table / board
  table?: { rows: string[]; cols: string[]; cells: (string | number | null)[][]; hi?: [number, number][]; done?: [number, number][] };
  board?: { n: number; queens: number[]; try?: [number, number]; bad?: [number, number] };
}

export interface TreeNode {
  id: string;
  label: string;
  children: (TreeNode | null)[];
  mark?: Mark;
}

export type InputKind = "array" | "search" | "graph" | "ops" | "number" | "none" | "strings";

export interface AlgoInput {
  array: number[];
  target: number;
  graph: GraphInput;
  ops: string; // e.g. "push 3, push 5, pop"
  n: number;
  strings: string[];
}

export interface GraphInput {
  nodes: string[];
  edges: { a: string; b: string; w: number }[];
  directed: boolean;
  start: string;
}

export interface Algorithm {
  id: string;
  category: "sorting" | "searching" | "structures" | "graphs" | "techniques";
  title: L;
  summary: L;
  input: InputKind;
  code: string[];
  complexity: { best: string; avg: string; worst: string; space: string };
  /** Builds every frame of the animation for the given input. */
  run: (input: AlgoInput) => Frame[];
  defaults?: Partial<AlgoInput>;
}
