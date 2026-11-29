import { SORTING } from "./sorting";
import { SEARCHING } from "./searching";
import { STRUCTURES } from "./structures";
import { GRAPHS, DEFAULT_GRAPH } from "./graphs";
import { TECHNIQUES } from "./techniques";
import type { AlgoInput, Algorithm } from "./types";

export const ALGORITHMS: Algorithm[] = [...SORTING, ...SEARCHING, ...STRUCTURES, ...GRAPHS, ...TECHNIQUES];
export const CATEGORIES = ["sorting", "searching", "structures", "graphs", "techniques"] as const;
export const findAlgorithm = (id: string | undefined) => ALGORITHMS.find((a) => a.id === id);

export function defaultInput(a: Algorithm): AlgoInput {
  return {
    array: [38, 27, 43, 3, 9, 82, 10, 55],
    target: 55,
    graph: DEFAULT_GRAPH,
    ops: "",
    n: 5,
    strings: ["ABCBDAB", "BDCABA"],
    ...a.defaults,
  };
}
