import { describe, expect, it } from "vitest";
import { ALGORITHMS, defaultInput, findAlgorithm } from "./index";
import { parseGraph } from "./graphs";
import { hashKey } from "./structures";

const run = (id: string, patch: Record<string, unknown> = {}) => {
  const a = findAlgorithm(id)!;
  return a.run({ ...defaultInput(a), ...patch });
};

describe("algorithm visualizer engines", () => {
  it("every algorithm produces frames whose lines exist in its code listing", () => {
    for (const a of ALGORITHMS) {
      const frames = a.run(defaultInput(a));
      expect(frames.length, a.id).toBeGreaterThan(1);
      for (const f of frames) {
        expect(f.line, a.id).toBeGreaterThanOrEqual(0);
        expect(f.line, a.id).toBeLessThan(a.code.length);
        expect(f.note.az && f.note.en, a.id).toBeTruthy();
      }
    }
  });

  it.each(["bubble", "selection", "insertion", "merge", "quick", "heap"])("%s sorts any input", (id) => {
    for (const input of [[5, 1, 4, 2, 8], [1, 2, 3], [9, 9, 1, 0, 9], [7], [64, 25, 12, 22, 11, 90, 3, 47, 3, 1]]) {
      const frames = run(id, { array: input });
      expect(frames.at(-1)!.arr).toEqual([...input].sort((x, y) => x - y));
    }
  });

  it("bubble sort stops early on sorted input (best case)", () => {
    const frames = run("bubble", { array: [1, 2, 3, 4, 5, 6] });
    expect(frames.at(-1)!.cmp).toBe(5);
  });

  it("binary search finds targets and reports misses", () => {
    const hit = run("binary", { array: [1, 3, 5, 7, 9, 11], target: 9 });
    expect(Object.values(hit.at(-1)!.marks ?? {})).toContain("found");
    const miss = run("binary", { array: [1, 3, 5, 7, 9, 11], target: 4 });
    expect(miss.at(-1)!.note.en).toContain("not found");
    expect(miss.at(-1)!.cmp).toBeLessThanOrEqual(3);
  });

  it("BFS and DFS visit in the documented order", () => {
    expect(String(run("bfs").at(-1)!.vars!.order)).toBe("A → B → C → D → E → F");
    expect(String(run("dfs").at(-1)!.vars!.order)).toBe("A → B → C → D → E → F");
  });

  it("Dijkstra computes shortest distances", () => {
    const dist = run("dijkstra").at(-1)!.graph!.dist!;
    expect(dist).toEqual({ A: 0, B: 3, C: 2, D: 8, E: 10, F: 13 });
  });

  it("parses graph text and rejects bad parts", () => {
    const g = parseGraph("X-Y:2, Y-Z", true, "X");
    expect(typeof g).toBe("object");
    if (typeof g === "object") expect(g.edges).toEqual([{ a: "X", b: "Y", w: 2 }, { a: "Y", b: "Z", w: 1 }]);
    expect(parseGraph("X-Y:-3", false, "X")).toBe("X-Y:-3");
    expect(parseGraph("hello world", false, "X")).toBe("hello world");
  });

  it("data structures behave like the real thing", () => {
    expect(run("stack").at(-1)!.cells!.map((c) => c.label)).toEqual(["3"]);
    const q = run("queue", { ops: "enqueue A, enqueue B, dequeue" }).at(-1)!;
    expect(q.cells!.map((c) => c.label)).toEqual(["B"]);
    const ll = run("linkedlist").at(-1)!;
    expect(ll.cells!.map((c) => c.label)).toEqual(["5", "20", "30"]);
    const heap = run("minheap", { ops: "push 5, push 3, push 8, push 1, pop" }).at(-1)!;
    expect(heap.arr![0]).toBe(3);
    expect(String(run("traversal").at(-1)!.vars!.output)).toBe("20, 30, 40, 50, 60, 70, 80");
    expect(run("coins", { n: 6 }).at(-1)!.table!.cells[0][6]).toBe(2);
    expect(run("lcs").at(-1)!.table!.cells[7][6]).toBe(4);
    const queens = run("queens", { n: 6 }).at(-1)!;
    expect(queens.board!.queens).toHaveLength(6);
  });

  it("hash function spreads keys over 7 buckets", () => {
    expect(hashKey("apple")).toBeGreaterThanOrEqual(0);
    expect(hashKey("apple")).toBeLessThan(7);
    const hashFrames = run("hashtable", { ops: "add a, add h, has h" });
    // 'a' (97) and 'h' (104) collide: 97 % 7 = 6, 104 % 7 = 6
    expect(hashFrames.some((f) => f.note.en.startsWith("Collision"))).toBe(true);
  });

  it("unknown commands are reported instead of crashing", () => {
    const f = run("stack", { ops: "jump 3" }).at(-1)!;
    expect(f.note.en).toContain("Unknown");
  });
});
