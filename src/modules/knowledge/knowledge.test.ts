import { describe, expect, it } from "vitest";
import { EDGES, TOPICS, learningPath, prereqsOf } from "./topics";
import { stronglyConnected } from "../../ui/graph/layout";
import { LANGUAGES } from "../../content/catalog/languages";

describe("knowledge graph", () => {
  it("has unique topics and edges between known topics", () => {
    const ids = TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [a, b] of EDGES) {
      expect(ids, a).toContain(a);
      expect(ids, b).toContain(b);
    }
    for (const t of TOPICS) if (t.lang) expect(LANGUAGES.some((l) => l.id === t.lang), t.id).toBe(true);
  });

  it("prerequisites form a DAG", () => {
    const prereq = EDGES.filter((e) => e[2] === "prereq").map(([from, to]) => ({ from, to }));
    const cycles = stronglyConnected(TOPICS.map((t) => t.id), prereq).filter((c) => c.length > 1);
    expect(cycles).toEqual([]);
  });

  it("orders a learning path so prerequisites come first", () => {
    const path = learningPath("fullstack");
    expect(path.at(-1)).toBe("fullstack");
    for (const id of path) for (const p of prereqsOf(id)) expect(path.indexOf(p), `${p} before ${id}`).toBeLessThan(path.indexOf(id));
    expect(path).toEqual(expect.arrayContaining(["html", "css", "javascript", "react", "sql", "http"]));
  });
});
