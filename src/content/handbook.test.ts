import { describe, expect, it } from "vitest";
import { HANDBOOKS } from "./handbookIndex";
import { LANGUAGES } from "./catalog/languages";
import { lessonsFor } from "./index";

describe("handbooks", () => {
  it("every language in the catalog has lessons or a handbook", () => {
    const missing = LANGUAGES.filter((l) => lessonsFor(l.id).length === 0 && !HANDBOOKS[l.id]).map((l) => l.id);
    expect(missing).toEqual([]);
  });

  it("each handbook belongs to a catalog language and has at least 8 complete chapters", () => {
    for (const hb of Object.values(HANDBOOKS)) {
      expect(LANGUAGES.some((l) => l.id === hb.language), hb.language).toBe(true);
      expect(hb.intro.az?.length ?? 0, hb.language).toBeGreaterThan(60);
      expect(hb.chapters.length, hb.language).toBeGreaterThanOrEqual(8);
      const ids = new Set<string>();
      for (const c of hb.chapters) {
        const where = `${hb.language}/${c.id}`;
        expect(ids.has(c.id), `duplicate ${where}`).toBe(false);
        ids.add(c.id);
        expect(c.title.az, where).toBeTruthy();
        expect(c.simple.az?.length ?? 0, where).toBeGreaterThan(80);
        expect(c.points.length, where).toBeGreaterThanOrEqual(3);
        for (const p of c.points) expect(p.az?.length ?? 0, where).toBeGreaterThan(15);
        expect(c.code.trim().split("\n").length, where).toBeGreaterThanOrEqual(2);
        expect(c.code, where).not.toMatch(/\t/);
      }
    }
  });
});
