import { describe, expect, it } from "vitest";
import { DEFAULT_LAWS, checkLaws } from "./laws";

describe("Ghost Laws", () => {
  const files = [
    { path: "src/app.ts", text: 'const apiKey = "sk-1234567890abcdef";\nconsole.log(x);\n' },
    { path: "src/ok.py", text: "print('hi')\n" },
  ];
  it("finds secrets, console calls and a missing test folder", () => {
    const v = checkLaws(DEFAULT_LAWS.filter((l) => l.enabled), files);
    expect(v.map((x) => `${x.law}:${x.line}`)).toEqual(["secrets:1", "console:2", "tests:0"]);
  });
  it("is satisfied when tests exist and respects extensions", () => {
    const v = checkLaws(DEFAULT_LAWS.filter((l) => l.id === "tests" || l.id === "console"), [...files, { path: "tests/test_app.py", text: "" }, { path: "a.py", text: "console.log(1)" }]);
    expect(v.map((x) => x.law)).toEqual(["console"]);
  });
  it("flags very large files", () => {
    const v = checkLaws(DEFAULT_LAWS.filter((l) => l.id === "bigfile"), [{ path: "big.ts", text: "x\n".repeat(900) }]);
    expect(v[0].text).toMatch(/> 800/);
  });
});
