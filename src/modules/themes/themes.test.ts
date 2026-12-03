import { describe, expect, it } from "vitest";
import { PRESETS, cssVars, sanitizeTheme } from "./engine";

describe("Theme Creator", () => {
  it("has the six presets", () => {
    expect(PRESETS.map((p) => p.name)).toEqual(["Ghost Cyber Purple", "Ghost Electric Blue", "Ghost Neon Violet", "Ghost Dark Glass", "Ghost Minimal", "Ghost Light Professional"]);
  });
  it("accepts valid imports and rejects broken ones", () => {
    const ok = sanitizeTheme({ ...PRESETS[0], name: "Mine", vars: { ...PRESETS[0].vars, radius: 99 } });
    expect(ok?.vars.radius).toBe(24);
    expect(sanitizeTheme({ name: "x", vars: { ...PRESETS[0].vars, accent: "red; background:url(x)" } })).toBeNull();
    expect(sanitizeTheme("nope")).toBeNull();
  });
  it("turns a theme into CSS variables", () => {
    const v = cssVars(PRESETS[1]);
    expect(v["--accent"]).toBe("#5aa0ff");
    expect(v["--glow"]).toMatch(/^rgb\(90 160 255 \/ 0\.35\)$/);
  });
});
