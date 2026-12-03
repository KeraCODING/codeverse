import { describe, expect, it } from "vitest";
import { b64decode, b64encode, decodeJwt, epochToIso, explainCron, formatJson, hash, hexToRgb, lineDiff, regexTest, rgbToHsl } from "./tools";

describe("developer utilities", () => {
  it("formats and validates JSON", () => {
    expect(formatJson('{"a":[1,2]}')).toEqual({ ok: true, out: '{\n  "a": [\n    1,\n    2\n  ]\n}' });
    expect(formatJson("{bad").ok).toBe(false);
  });
  it("tests regular expressions safely", () => {
    const r = regexTest("(\\d+)-(\\w)", "", "12-a 7-b");
    expect(r.ok && r.matches.map((m) => m.groups)).toEqual([["12", "a"], ["7", "b"]]);
    expect(regexTest("(", "", "x").ok).toBe(false);
    const empty = regexTest("x*", "", "abc");
    expect(empty.ok && empty.matches.length).toBe(4);
  });
  it("round-trips base64 with Unicode and decodes JWTs", () => {
    expect(b64decode(b64encode("Salam, dünya ə"))).toBe("Salam, dünya ə");
    const jwt = `${b64encode('{"alg":"HS256"}')}.${b64encode('{"sub":"1","exp":2000000000}')}.sig`.replace(/=/g, "");
    expect(decodeJwt(jwt)?.expires).toBe("2033-05-18T03:33:20.000Z");
    expect(decodeJwt("nope")).toBeNull();
  });
  it("hashes, converts colours, explains cron, diffs and converts epochs", async () => {
    expect(await hash("SHA-256", "abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(hexToRgb("#8b5cf6")).toEqual([139, 92, 246]);
    expect(rgbToHsl([255, 0, 0])).toEqual([0, 100, 50]);
    expect(explainCron("30 9 * * 1-5", ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"])).toBe("09:30 · 1-5");
    expect(explainCron("99 * * * *", [])).toBeNull();
    expect(lineDiff("a\nb\nc", "a\nx\nc").map((d) => d.tag + d.text)).toEqual([" a", "-b", "+x", " c"]);
    expect(epochToIso("0")).toBe("1970-01-01T00:00:00.000Z");
  });
});
