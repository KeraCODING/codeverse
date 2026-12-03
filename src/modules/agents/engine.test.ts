import { describe, expect, it } from "vitest";
import { codeBlocks, parsePlan, stats, type Run } from "./engine";

describe("agents", () => {
  it("parses a JSON plan with roles, inside extra prose", () => {
    const p = parsePlan('Here is the plan:\n[{"title":"Design the schema","role":"architect"},{"title":"Write the API","role":"coder"},{"title":"Add tests","role":"unknown"}]');
    expect(p).toEqual([{ title: "Design the schema", role: "architect" }, { title: "Write the API", role: "coder" }, { title: "Add tests", role: "tester" }]);
  });
  it("falls back to a numbered list and caps at 8 steps", () => {
    expect(parsePlan("1. Plan the structure\n2) Implement login\n- Write README docs").map((x) => x.role)).toEqual(["architect", "coder", "writer"]);
    expect(parsePlan(Array.from({ length: 12 }, (_, i) => `${i + 1}. Step number ${i}`).join("\n"))).toHaveLength(8);
    expect(parsePlan("no steps here")).toEqual([]);
  });
  it("extracts code blocks and their file paths", () => {
    const b = codeBlocks("Text\n```ts\n// src/app.ts\nexport const x = 1;\n```\n```python\nprint(1)\n```");
    expect(b).toEqual([{ lang: "ts", path: "src/app.ts", code: "export const x = 1;\n" }, { lang: "python", path: null, code: "print(1)\n" }]);
  });
  it("computes observatory statistics from runs", () => {
    const base = { goal: "g", context: "", lead: "coder", team: false, review: false, provider: "ollama", model: "m", chars: 10, calls: 2 } as const;
    const runs: Run[] = [
      { ...base, id: "a", status: "done", createdAt: 0, endedAt: 2000, steps: [{ title: "x", role: "coder", status: "done", output: "" }] },
      { ...base, id: "b", status: "failed", createdAt: 0, endedAt: 4000, steps: [] },
    ];
    const s = stats(runs);
    expect([s.runs, s.done, s.failed, s.avgMs, s.chars, s.calls]).toEqual([2, 1, 1, 3000, 20, 4]);
    expect(s.byRole).toEqual([["coder", 1]]);
  });
});
