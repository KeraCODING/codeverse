import { describe, expect, it } from "vitest";
import { COMMANDS, SCENARIOS, runCommand, score, series } from "./scenarios";

describe("incident simulator", () => {
  it("scenarios are consistent", () => {
    for (const s of SCENARIOS) {
      expect(s.cause).toBeLessThan(s.causes.length);
      expect(s.actions.filter((a) => a.kind === "fix")).toHaveLength(1);
      for (const c of [...s.clues, ...Object.keys(s.outputs)]) expect(COMMANDS[c], `${s.id}: ${c}`).toBeDefined();
      expect(s.clues.length).toBeGreaterThanOrEqual(2);
    }
  });
  it("commands cost time and reveal evidence", () => {
    const s = SCENARIOS[0];
    const r = runCommand(s, "  kubectl   logs api ");
    expect(r.known && r.clue && r.cost > 0).toBe(true);
    expect(runCommand(s, "rm -rf /").known).toBe(false);
    expect(runCommand(s, "df -h").output).toContain("nothing unusual");
  });
  it("metrics cross the threshold after the incident starts", () => {
    for (const s of SCENARIOS)
      for (const m of s.metrics) {
        const d = series(m);
        if (m.peak > m.threshold && m.base < m.threshold) expect(d[d.length - 1]).toBeGreaterThan(m.threshold);
        expect(d[0]).toBeLessThan(Math.max(m.threshold, m.base * 1.2));
      }
  });
  it("scoring rewards a careful response", () => {
    const s = SCENARIOS[0];
    const perfect = score(s, { cause: true, fixed: true, harmful: 0, minutes: 8, clues: 3, report: 1 });
    const reckless = score(s, { cause: false, fixed: true, harmful: 2, minutes: 40, clues: 0, report: 0 });
    expect(perfect).toBe(100);
    expect(reckless).toBeLessThan(30);
  });
});
