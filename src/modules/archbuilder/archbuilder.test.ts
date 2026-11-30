import { describe, expect, it } from "vitest";
import { TEMPLATES, requestPath, review, type Diagram } from "./model";

const tpl = (id: string): Diagram => {
  const t = TEMPLATES.find((x) => x.id === id)!;
  return { id: "t", name: id, comps: t.comps, links: t.links, updatedAt: 0 };
};

describe("architecture builder", () => {
  it("templates reference only their own components", () => {
    for (const t of TEMPLATES) {
      const ids = new Set(t.comps.map((c) => c.id));
      for (const lk of t.links) expect(ids.has(lk.from) && ids.has(lk.to), `${t.id} ${lk.id}`).toBe(true);
    }
  });
  it("flags a client talking straight to the database", () => {
    const d: Diagram = { id: "x", name: "x", updatedAt: 0, comps: [
      { id: "w", kind: "web", name: "Web", tech: "", x: 0, y: 0, notes: "" },
      { id: "db", kind: "db", name: "DB", tech: "", x: 0, y: 0, notes: "" },
    ], links: [{ id: "l", from: "w", to: "db", protocol: "SQL", label: "", async: false }] };
    expect(review(d).some((w) => w.level === "warn" && w.ids.includes("w"))).toBe(true);
  });
  it("flags an unconnected component", () => {
    const d = tpl("monolith");
    d.comps = [...d.comps, { id: "lonely", kind: "cache", name: "Cache", tech: "", x: 0, y: 0, notes: "" }];
    expect(review(d).some((w) => w.ids.includes("lonely"))).toBe(true);
  });
  it("monolith template has no hard warnings", () => {
    expect(review(tpl("monolith")).filter((w) => w.level === "warn")).toEqual([]);
  });
  it("traces a request path along links", () => {
    const d = tpl("monolith");
    expect(requestPath(d, "w", "db")).toEqual(["w", "lb", "app", "db"]);
    expect(requestPath(d, "db", "w")).toEqual(["db"]);
  });
});
