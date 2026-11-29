import { describe, expect, it } from "vitest";
import { PROJECTS } from "./content";
import { applyRetro, canPlan, evaluate, grade, isMine, newGame, nextDay, solve, startSprint, startTask, type Game } from "./engine";

function play(project: string, role: "developer" | "lead" | "tester" | "pm", perfect: boolean): Game {
  let g = newGame(project, role);
  for (let guard = 0; guard < 200 && g.phase !== "finished"; guard++) {
    if (g.phase === "planning") {
      const planned = new Set<string>();
      for (const c of g.cards.filter((c) => c.col === "backlog")) if (canPlan(g, c.id, planned)) planned.add(c.id);
      g = startSprint(g, [...planned]);
    } else if (g.phase === "retro") g = applyRetro(g, "tests");
    else {
      for (const c of g.cards.filter((c) => isMine(g, c.id) && (c.col === "todo" || c.col === "doing"))) {
        if (c.col === "todo") { const r = startTask(g, c.id); if (r.error) continue; g = r.game; }
        g = solve(g, c.id, perfect ? 1 : 0);
      }
      g = nextDay(g);
    }
  }
  return g;
}

describe("company simulator", () => {
  it("every challenge's answer key is valid", () => {
    for (const p of PROJECTS)
      for (const t of p.tasks) {
        const c = t.challenge;
        if (c.kind === "choice") expect(c.answer).toBeLessThan(c.options.length);
        if (c.kind === "multi") c.answers.forEach((a) => expect(a).toBeLessThan(c.options.length));
        for (const d of t.dependsOn ?? []) expect(p.tasks.some((x) => x.id === d)).toBe(true);
      }
  });
  it("grades choice, multi and order answers", () => {
    const t = PROJECTS[0].tasks;
    expect(grade(t[0].challenge, 1)).toBe(1);
    expect(grade(t[3].challenge, [0, 1, 3])).toBe(1);
    expect(grade(t[3].challenge, [0, 1, 2, 3])).toBeCloseTo(2 / 3);
    expect(grade(t.find((x) => x.type === "release")!.challenge, [0, 1, 2, 3, 4])).toBe(1);
  });
  it("a full game finishes for every project and role, and skill matters", () => {
    for (const p of PROJECTS)
      for (const role of ["developer", "lead", "tester", "pm"] as const) {
        const good = play(p.id, role, true);
        const bad = play(p.id, role, false);
        expect(good.phase).toBe("finished");
        expect(evaluate(good).total).toBeGreaterThanOrEqual(evaluate(bad).total);
      }
  });
  it("events add unplanned work", () => {
    const g = play("todo", "developer", true);
    expect(g.cards.some((c) => c.id === "t-bug")).toBe(true);
  });
});
