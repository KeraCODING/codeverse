import { describe, expect, it } from "vitest";
import { columnCount, columnWidth, fpsFor, intensityFor, paletteFor, pxPerSecond, sourceFor, RAIN_COLORS, RAIN_STYLES } from "./codeRain";
import { RAIN_COLOR_VALUES, RAIN_STYLE_VALUES, sanitizeSettings, DEFAULT_SETTINGS } from "../../core/settings/schema";
import { MODULES } from "../../app/modules";

describe("Ghost Code Rain", () => {
  it("keeps editors and forms clean and shows on showcase screens", () => {
    for (const quiet of ["codelab", "notes", "dbstudio", "apistudio", "settings", "lessons"]) expect(intensityFor(quiet, "all")).toBe(0);
    expect(intensityFor("dashboard", "all")).toBe(1);
    expect(intensityFor("aicenter", "all")).toBe(1);
    expect(intensityFor("dashboard", "build")).toBeLessThan(intensityFor("dashboard", "learn"));
  });

  it("only knows real modules", () => {
    const ids = new Set(MODULES.map((m) => m.id));
    for (const id of ["codelab", "notes", "dashboard", "aicenter", "galaxy"]) expect(ids.has(id)).toBe(true);
  });

  it("density, speed and frame budget stay within safe limits", () => {
    expect(columnWidth(1)).toBeGreaterThan(columnWidth(10));
    expect(columnCount(3840, 10)).toBeLessThanOrEqual(240);
    expect(columnCount(10, 1)).toBe(1);
    expect(pxPerSecond(10, 0)).toBeLessThan(pxPerSecond(10, 1)); // far layer slower = parallax
    expect(fpsFor("reduced")).toBe(0);
    expect(fpsFor("none")).toBe(0);
    expect(fpsFor("balanced")).toBeLessThanOrEqual(30);
  });

  it("has a palette and a source for every option", () => {
    expect([...RAIN_COLORS]).toEqual([...RAIN_COLOR_VALUES]);
    expect([...RAIN_STYLES]).toEqual([...RAIN_STYLE_VALUES]);
    for (const c of RAIN_COLORS) for (const light of [true, false]) expect(paletteFor(c, light)).toHaveLength(2);
    for (const s of RAIN_STYLES) expect(sourceFor(s).length).toBeGreaterThan(1);
  });

  it("validates its settings", () => {
    expect(DEFAULT_SETTINGS.codeRain).toBe(true);
    const { rejected } = sanitizeSettings({ codeRainOpacity: 99, codeRainSpeed: 0, codeRainColor: "red", codeRainStyle: "matrix", codeRainGlow: "yes" });
    expect(rejected.sort()).toEqual(["codeRainColor", "codeRainGlow", "codeRainOpacity", "codeRainSpeed", "codeRainStyle"]);
  });
});
