import { describe, expect, it } from "vitest";
import { compile, lex, optimize, toIR, parse, irText } from "./minilang";
import { SAMPLES } from "./samples";

describe("MiniLang compiler pipeline", () => {
  it("lexes keywords, identifiers, numbers and operators with positions", () => {
    const t = lex("let x = 10 >= y;");
    expect(t.map((x) => `${x.type}:${x.value}`)).toEqual(["kw:let", "ident:x", "op:=", "num:10", "op:>=", "ident:y", "punct:;", "eof:"]);
    expect(t[3]).toMatchObject({ line: 1, col: 9 });
  });

  it("respects operator precedence and associativity", () => {
    const r = compile("print(2 + 3 * 4);\nprint(20 - 5 - 3);\nprint((2 + 3) * 4);\nprint(7 / 2);\nprint(-3 + 1);");
    expect(r.run!.output).toEqual(["14", "12", "20", "3", "-2"]);
  });

  it("runs every sample that should compile and reports errors at the right stage", () => {
    const out = Object.fromEntries(SAMPLES.map((s) => [s.id, compile(s.code)]));
    expect(out.arith.run!.output).toEqual(["14"]);
    expect(out.branch.run!.output).toEqual(["2"]);
    expect(out.loop.run!.output).toEqual(["120"]);
    expect(out.dead.run!.output).toEqual(["100"]);
    expect(out["type-error"].error).toMatchObject({ stage: "semantic", line: 3 });
    expect(out["syntax-error"].error).toMatchObject({ stage: "parser", line: 2 });
  });

  it("optimises without changing behaviour", () => {
    const loop = compile(SAMPLES.find((s) => s.id === "loop")!.code);
    const unopt = toIR(parse(lex(SAMPLES.find((s) => s.id === "loop")!.code)));
    expect(loop.opt!.ir.length).toBeLessThanOrEqual(unopt.length);
    const arith = compile(SAMPLES[0].code);
    expect(arith.opt!.ir.map(irText)).toEqual(["x = 14", "y = 14", "print 14"]);
    const dead = compile(SAMPLES.find((s) => s.id === "dead")!.code);
    expect(dead.opt!.ir.some((x) => x.op === "print" && x.a === 999)).toBe(false);
    expect(dead.opt!.log.some((x) => x.startsWith("branch"))).toBe(true);
  });

  it("does not propagate loop variables as constants", () => {
    const r = compile("let i = 0;\nlet s = 0;\nwhile (i < 4) {\n  s = s + i;\n  i = i + 1;\n}\nprint(s);");
    expect(r.run!.output).toEqual(["6"]);
  });

  it("keeps shadowed block variables apart", () => {
    const r = compile("let x = 1;\nif (true) {\n  let x = 2;\n  print(x);\n}\nprint(x);");
    expect(r.run!.output).toEqual(["2", "1"]);
  });

  it("finds semantic errors", () => {
    expect(compile("print(y);").error).toMatchObject({ stage: "semantic", message: expect.stringContaining("not declared") });
    expect(compile("let a = 1;\nlet a = 2;").error?.message).toContain("already declared");
    expect(compile("if (1) { print(1); }").error?.message).toContain("boolean");
    expect(compile("let a = 1;\na = true;").error?.message).toContain("cannot assign");
    expect(compile("let a = 1 $ 2;").error).toMatchObject({ stage: "lexer" });
  });

  it("stops endless loops in the VM", () => {
    expect(compile("let a = 1;\nwhile (a > 0) { a = a + 1; }").error).toMatchObject({ stage: "runtime" });
  });

  it("optimize never removes prints", () => {
    const ir = toIR(parse(lex("let a = 5;\nprint(a * 1);\nprint(a + 0);")));
    expect(optimize(ir).ir.filter((x) => x.op === "print")).toHaveLength(2);
  });
});
