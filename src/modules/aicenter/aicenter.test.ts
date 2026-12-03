import { describe, expect, it } from "vitest";
import { AGENT_ROLES, MODEL_SUGGESTIONS, formatBytes, isValidModelName, loadRoles, parsePullLine, saveRoles, suggestModels } from "./api";
import { MODE_MODULES, inMode } from "../../app/workModes";
import { MODULES } from "../../app/modules";
import { DEFAULT_SETTINGS, sanitizeSettings } from "../../core/settings/schema";
import { motionLevel } from "../../core/theme/theme";
import az from "../../core/i18n/locales/az.json";
import en from "../../core/i18n/locales/en.json";
import tr from "../../core/i18n/locales/tr.json";
import ru from "../../core/i18n/locales/ru.json";

describe("AI Control Center helpers", () => {
  it("accepts real Ollama model names and rejects anything else", () => {
    for (const ok of ["llama3.2:3b", "qwen2.5-coder:1.5b", "library/mistral", "gemma3"]) expect(isValidModelName(ok)).toBe(true);
    for (const bad of ["", "a b", "http://x", "../etc", "x;rm -rf", ":tag", "a:b:c"]) expect(isValidModelName(bad)).toBe(false);
    for (const s of MODEL_SUGGESTIONS) expect(isValidModelName(s.name)).toBe(true);
  });

  it("parses the pull stream, including errors and junk", () => {
    expect(parsePullLine('{"status":"pulling abc","completed":5,"total":10}')).toEqual({ status: "pulling abc", completed: 5, total: 10 });
    expect(parsePullLine('{"status":"success"}')?.status).toBe("success");
    expect(parsePullLine('{"error":"model not found"}')?.error).toBe("model not found");
    expect(parsePullLine("")).toBeNull();
    expect(parsePullLine("{not json")).toBeNull();
  });

  it("suggests only models that fit in memory, largest first", () => {
    const four = suggestModels(4 * 1024 ** 3).map((m) => m.name);
    expect(four).not.toContain("qwen2.5-coder:7b");
    expect(four.length).toBeGreaterThan(0);
    const big = suggestModels(32 * 1024 ** 3);
    expect(big[0].approxGb).toBeGreaterThanOrEqual(big[big.length - 1].approxGb);
  });

  it("formats byte sizes", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1536)).toBe("2 KB");
    expect(formatBytes(4.7 * 1024 ** 3)).toBe("4.7 GB");
  });

  it("stores only valid role assignments", () => {
    localStorage.setItem("gc.ai.roles", JSON.stringify({ coder: "qwen2.5-coder:1.5b", planner: "bad name", hacker: "x" }));
    expect(loadRoles()).toEqual({ coder: "qwen2.5-coder:1.5b" });
    saveRoles({ tester: "llama3.2:3b" });
    expect(loadRoles()).toEqual({ tester: "llama3.2:3b" });
  });
});

describe("work modes", () => {
  it("only reference existing modules", () => {
    const ids = new Set(MODULES.map((m) => m.id));
    for (const list of Object.values(MODE_MODULES)) for (const id of list) expect(ids.has(id), id).toBe(true);
  });

  it("every listed module is reachable from at least one mode", () => {
    for (const m of MODULES.filter((x) => !x.hidden)) {
      const modes = (["learn", "build", "analyze"] as const).filter((mode) => inMode(m, mode));
      expect(modes.length, m.id).toBeGreaterThan(0);
    }
  });

  it("keeps settings visible in every mode", () => {
    const settings = MODULES.find((m) => m.id === "settings")!;
    for (const mode of ["all", "learn", "build", "analyze"] as const) expect(inMode(settings, mode)).toBe(true);
  });
});

describe("motion and theme settings", () => {
  it("new installs start on the Cyber theme with balanced motion", () => {
    expect(DEFAULT_SETTINGS.theme).toBe("cyber");
    expect(DEFAULT_SETTINGS.motion).toBe("balanced");
  });

  it("keeps 0.5.x settings working (legacy reduce-motion switch)", () => {
    const { settings, rejected } = sanitizeSettings({ theme: "dark", accent: "slate", reduceMotion: true });
    expect(rejected).toEqual([]);
    expect(motionLevel(settings)).toBe("reduced");
    expect(motionLevel({ ...settings, motion: "none" })).toBe("none");
    expect(motionLevel({ ...settings, reduceMotion: false, lowResourceMode: true, motion: "full" })).toBe("reduced");
    expect(sanitizeSettings({ motion: "turbo" }).rejected).toEqual(["motion"]);
  });
});

describe("four languages", () => {
  const keys = [
    ...AGENT_ROLES.flatMap((r) => [`aicenter.role.${r}`, `aicenter.role.${r}.desc`]),
    "module.aicenter.title", "module.aicenter.desc", "mode.learn", "mode.build", "mode.analyze", "mode.all",
    "motion.full", "motion.balanced", "motion.reduced", "motion.none", "theme.cyber", "accent.ghost",
  ];
  it.each([["az", az], ["en", en], ["tr", tr], ["ru", ru]])("%s has every new key", (_l, dict) => {
    for (const k of keys) expect((dict as Record<string, string>)[k], k).toBeTruthy();
  });
});
