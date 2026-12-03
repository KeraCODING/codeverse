import { describe, expect, it } from "vitest";
import { classify, journey } from "./journey";

describe("data journey", () => {
  it("classifies each appearance", () => {
    expect(classify("const userEmail = form.email;", "userEmail", "a.ts")).toBe("define");
    expect(classify("import { userEmail } from './x'", "userEmail", "a.ts")).toBe("import");
    expect(classify("userEmail = userEmail.trim()", "userEmail", "a.ts")).toBe("write");
    expect(classify("fetch('/api', { body: JSON.stringify({ userEmail }) })", "userEmail", "a.ts")).toBe("network");
    expect(classify("localStorage.setItem('e', userEmail)", "userEmail", "a.ts")).toBe("storage");
    expect(classify("<p>{userEmail}</p>", "userEmail", "a.tsx")).toBe("render");
    expect(classify("if (userEmail.includes('@'))", "userEmail", "a.ts")).toBe("read");
    expect(classify("expect(userEmail).toBe(1)", "userEmail", "a.test.ts")).toBe("test");
  });
  it("orders files from the definition and ignores partial-word hits", () => {
    const j = journey([
      { path: "ui.tsx", line: 3, text: "<b>{total}</b>" },
      { path: "cart.ts", line: 1, text: "export const total = sum(items);" },
      { path: "cart.ts", line: 9, text: "const subtotal = 1" },
    ], "total");
    expect(j.files.map((f) => f.file)).toEqual(["cart.ts", "ui.tsx"]);
    expect(j.stops).toHaveLength(2);
  });
});
