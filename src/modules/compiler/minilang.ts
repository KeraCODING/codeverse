// MiniLang: a tiny JavaScript-like language with a complete, real compiler pipeline:
// lexer → tokens → parser → AST → semantic analysis → three-address IR → optimiser →
// stack-machine bytecode → "machine code" (byte encoding) → virtual machine.

export interface Token {
  type: "kw" | "ident" | "num" | "op" | "punct" | "eof";
  value: string;
  line: number;
  col: number;
}

export class CompileError extends Error {
  constructor(
    public stage: "lexer" | "parser" | "semantic" | "runtime",
    message: string,
    public line: number,
    public col: number,
  ) {
    super(message);
  }
}

const KEYWORDS = new Set(["let", "if", "else", "while", "print", "true", "false"]);
const OPS = ["==", "!=", "<=", ">=", "&&", "||", "+", "-", "*", "/", "%", "<", ">", "!", "="];

export function lex(src: string): Token[] {
  const out: Token[] = [];
  let i = 0, line = 1, col = 1;
  const adv = (n = 1) => {
    for (let k = 0; k < n; k++) {
      if (src[i] === "\n") {
        line++;
        col = 1;
      } else col++;
      i++;
    }
  };
  while (i < src.length) {
    const c = src[i];
    if (c === " " || c === "\t" || c === "\r" || c === "\n") {
      adv();
      continue;
    }
    if (c === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") adv();
      continue;
    }
    const start = { line, col };
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9]/.test(src[j])) j++;
      out.push({ type: "num", value: src.slice(i, j), ...start });
      adv(j - i);
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
      const word = src.slice(i, j);
      out.push({ type: KEYWORDS.has(word) ? "kw" : "ident", value: word, ...start });
      adv(j - i);
      continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) {
      out.push({ type: "op", value: op, ...start });
      adv(op.length);
      continue;
    }
    if ("(){};".includes(c)) {
      out.push({ type: "punct", value: c, ...start });
      adv();
      continue;
    }
    throw new CompileError("lexer", `Unexpected character '${c}'`, line, col);
  }
  out.push({ type: "eof", value: "", line, col });
  return out;
}

// ------------------------------------------------------------------ AST
export type Expr =
  | { kind: "Num"; value: number; line: number }
  | { kind: "Bool"; value: boolean; line: number }
  | { kind: "Var"; name: string; line: number; col: number }
  | { kind: "Unary"; op: string; arg: Expr; line: number }
  | { kind: "Binary"; op: string; left: Expr; right: Expr; line: number; col: number };
export type Stmt =
  | { kind: "Let"; name: string; init: Expr; line: number; col: number }
  | { kind: "Assign"; name: string; value: Expr; line: number; col: number }
  | { kind: "Print"; value: Expr; line: number }
  | { kind: "If"; test: Expr; then: Stmt[]; else: Stmt[] | null; line: number }
  | { kind: "While"; test: Expr; body: Stmt[]; line: number };
export interface Program {
  kind: "Program";
  body: Stmt[];
}

const PREC: Record<string, number> = { "||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6 };

export function parse(tokens: Token[]): Program {
  let p = 0;
  const peek = () => tokens[p];
  const fail = (msg: string, t = peek()): never => {
    throw new CompileError("parser", msg, t.line, t.col);
  };
  const expect = (value: string) => {
    const t = peek();
    if (t.value !== value || t.type === "eof") fail(`Expected '${value}' but found ${t.type === "eof" ? "end of input" : `'${t.value}'`}`);
    p++;
    return t;
  };
  const block = (): Stmt[] => {
    expect("{");
    const list: Stmt[] = [];
    while (peek().value !== "}") {
      if (peek().type === "eof") fail("Missing '}'");
      list.push(statement());
    }
    expect("}");
    return list;
  };
  const statement = (): Stmt => {
    const t = peek();
    if (t.type === "kw" && t.value === "let") {
      p++;
      const id = peek();
      if (id.type !== "ident") fail("Expected a variable name after 'let'");
      p++;
      expect("=");
      const init = expression(0);
      expect(";");
      return { kind: "Let", name: id.value, init, line: id.line, col: id.col };
    }
    if (t.type === "kw" && t.value === "print") {
      p++;
      expect("(");
      const value = expression(0);
      expect(")");
      expect(";");
      return { kind: "Print", value, line: t.line };
    }
    if (t.type === "kw" && t.value === "if") {
      p++;
      expect("(");
      const test = expression(0);
      expect(")");
      const then = block();
      let els: Stmt[] | null = null;
      if (peek().value === "else") {
        p++;
        els = peek().value === "if" ? [statement()] : block();
      }
      return { kind: "If", test, then, else: els, line: t.line };
    }
    if (t.type === "kw" && t.value === "while") {
      p++;
      expect("(");
      const test = expression(0);
      expect(")");
      return { kind: "While", test, body: block(), line: t.line };
    }
    if (t.type === "ident" && tokens[p + 1]?.value === "=") {
      p += 2;
      const value = expression(0);
      expect(";");
      return { kind: "Assign", name: t.value, value, line: t.line, col: t.col };
    }
    return fail(`Unexpected '${t.value || "end of input"}' — a statement must start with let, print, if, while or an assignment`);
  };
  const primary = (): Expr => {
    const t = peek();
    if (t.type === "num") {
      p++;
      return { kind: "Num", value: Number(t.value), line: t.line };
    }
    if (t.type === "kw" && (t.value === "true" || t.value === "false")) {
      p++;
      return { kind: "Bool", value: t.value === "true", line: t.line };
    }
    if (t.type === "ident") {
      p++;
      return { kind: "Var", name: t.value, line: t.line, col: t.col };
    }
    if (t.value === "(") {
      p++;
      const e = expression(0);
      expect(")");
      return e;
    }
    if (t.value === "-" || t.value === "!") {
      p++;
      return { kind: "Unary", op: t.value, arg: primary(), line: t.line };
    }
    return fail(`Expected a value but found ${t.type === "eof" ? "end of input" : `'${t.value}'`}`);
  };
  // precedence climbing
  const expression = (minPrec: number): Expr => {
    let left = primary();
    for (;;) {
      const t = peek();
      const prec = t.type === "op" ? PREC[t.value] : undefined;
      if (prec === undefined || prec <= minPrec - 1 || prec < minPrec) break;
      p++;
      const right = expression(prec + 1);
      left = { kind: "Binary", op: t.value, left, right, line: t.line, col: t.col };
    }
    return left;
  };
  const body: Stmt[] = [];
  while (peek().type !== "eof") body.push(statement());
  return { kind: "Program", body };
}

// ------------------------------------------------------------------ semantic analysis
export type Type = "number" | "bool";
export interface SemanticInfo {
  symbols: { name: string; type: Type; line: number }[];
  notes: string[];
}

export function analyze(prog: Program): SemanticInfo {
  const scopes: Map<string, Type>[] = [new Map()];
  const symbols: SemanticInfo["symbols"] = [];
  const notes: string[] = [];
  const lookup = (name: string) => {
    for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name)!;
    return undefined;
  };
  const typeOf = (e: Expr): Type => {
    switch (e.kind) {
      case "Num":
        return "number";
      case "Bool":
        return "bool";
      case "Var": {
        const t = lookup(e.name);
        if (!t) throw new CompileError("semantic", `'${e.name}' is not declared (use 'let ${e.name} = ...' first)`, e.line, e.col);
        return t;
      }
      case "Unary": {
        const t = typeOf(e.arg);
        if (e.op === "-" && t !== "number") throw new CompileError("semantic", "Unary '-' needs a number", e.line, 1);
        if (e.op === "!" && t !== "bool") throw new CompileError("semantic", "'!' needs a boolean", e.line, 1);
        return t;
      }
      case "Binary": {
        const a = typeOf(e.left), b = typeOf(e.right);
        if (["+", "-", "*", "/", "%"].includes(e.op)) {
          if (a !== "number" || b !== "number") throw new CompileError("semantic", `'${e.op}' needs two numbers (got ${a} and ${b})`, e.line, e.col);
          if ((e.op === "/" || e.op === "%") && e.right.kind === "Num" && e.right.value === 0) throw new CompileError("semantic", "Division by the constant 0", e.line, e.col);
          return "number";
        }
        if (["<", ">", "<=", ">="].includes(e.op)) {
          if (a !== "number" || b !== "number") throw new CompileError("semantic", `'${e.op}' compares numbers (got ${a} and ${b})`, e.line, e.col);
          return "bool";
        }
        if (e.op === "&&" || e.op === "||") {
          if (a !== "bool" || b !== "bool") throw new CompileError("semantic", `'${e.op}' needs two booleans (got ${a} and ${b})`, e.line, e.col);
          return "bool";
        }
        if (a !== b) throw new CompileError("semantic", `Cannot compare ${a} with ${b}`, e.line, e.col);
        return "bool";
      }
    }
  };
  const stmts = (list: Stmt[]) => list.forEach(stmt);
  const stmt = (s: Stmt) => {
    switch (s.kind) {
      case "Let": {
        const t = typeOf(s.init);
        if (scopes[scopes.length - 1].has(s.name)) throw new CompileError("semantic", `'${s.name}' is already declared in this scope`, s.line, s.col);
        scopes[scopes.length - 1].set(s.name, t);
        symbols.push({ name: s.name, type: t, line: s.line });
        break;
      }
      case "Assign": {
        const t = lookup(s.name);
        if (!t) throw new CompileError("semantic", `'${s.name}' is not declared`, s.line, s.col);
        const v = typeOf(s.value);
        if (v !== t) throw new CompileError("semantic", `'${s.name}' is ${t}, cannot assign a ${v}`, s.line, s.col);
        break;
      }
      case "Print":
        typeOf(s.value);
        break;
      case "If":
      case "While": {
        const t = typeOf(s.test);
        if (t !== "bool") throw new CompileError("semantic", `The ${s.kind === "If" ? "if" : "while"} condition must be a boolean, not a ${t}`, s.line, 1);
        scopes.push(new Map());
        stmts(s.kind === "If" ? s.then : s.body);
        scopes.pop();
        if (s.kind === "If" && s.else) {
          scopes.push(new Map());
          stmts(s.else);
          scopes.pop();
        }
        if (s.kind === "While" && s.test.kind === "Bool" && s.test.value) notes.push(`line ${s.line}: while (true) never ends`);
        break;
      }
    }
  };
  stmts(prog.body);
  return { symbols, notes };
}

// ------------------------------------------------------------------ IR (three-address code)
export type Operand = string | number | boolean;
export type IR =
  | { op: "assign"; dst: string; src: Operand }
  | { op: "bin"; dst: string; a: Operand; o: string; b: Operand }
  | { op: "un"; dst: string; o: string; a: Operand }
  | { op: "print"; a: Operand }
  | { op: "label"; name: string }
  | { op: "goto"; label: string }
  | { op: "iffalse"; a: Operand; label: string };

export function toIR(prog: Program): IR[] {
  const out: IR[] = [];
  let t = 0, lbl = 0;
  const temp = () => `t${++t}`;
  const label = () => `L${++lbl}`;
  // Block-scoped names get unique suffixes so shadowed variables stay distinct in the IR.
  const scopes: Map<string, string>[] = [new Map()];
  let uniq = 0;
  const resolve = (name: string) => {
    for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].has(name)) return scopes[i].get(name)!;
    return name;
  };
  const expr = (e: Expr): Operand => {
    switch (e.kind) {
      case "Num":
        return e.value;
      case "Bool":
        return e.value;
      case "Var":
        return resolve(e.name);
      case "Unary": {
        const a = expr(e.arg);
        const d = temp();
        out.push({ op: "un", dst: d, o: e.op, a });
        return d;
      }
      case "Binary": {
        const a = expr(e.left), b = expr(e.right);
        const d = temp();
        out.push({ op: "bin", dst: d, a, o: e.op, b });
        return d;
      }
    }
  };
  const stmts = (list: Stmt[]) => {
    scopes.push(new Map());
    list.forEach(stmt);
    scopes.pop();
  };
  const stmt = (s: Stmt) => {
    switch (s.kind) {
      case "Let": {
        const v = expr(s.init);
        const name = scopes.length > 1 && [...scopes.slice(0, -1)].some((m) => m.has(s.name)) ? `${s.name}_${++uniq}` : s.name;
        scopes[scopes.length - 1].set(s.name, name);
        out.push({ op: "assign", dst: name, src: v });
        break;
      }
      case "Assign":
        out.push({ op: "assign", dst: resolve(s.name), src: expr(s.value) });
        break;
      case "Print":
        out.push({ op: "print", a: expr(s.value) });
        break;
      case "If": {
        const elseL = label(), endL = label();
        out.push({ op: "iffalse", a: expr(s.test), label: s.else ? elseL : endL });
        stmts(s.then);
        if (s.else) {
          out.push({ op: "goto", label: endL });
          out.push({ op: "label", name: elseL });
          stmts(s.else);
        }
        out.push({ op: "label", name: endL });
        break;
      }
      case "While": {
        const top = label(), end = label();
        out.push({ op: "label", name: top });
        out.push({ op: "iffalse", a: expr(s.test), label: end });
        stmts(s.body);
        out.push({ op: "goto", label: top });
        out.push({ op: "label", name: end });
        break;
      }
    }
  };
  prog.body.forEach(stmt);
  return out;
}

export const showOperand = (o: Operand) => String(o);
export function irText(ir: IR): string {
  switch (ir.op) {
    case "assign":
      return `${ir.dst} = ${showOperand(ir.src)}`;
    case "bin":
      return `${ir.dst} = ${showOperand(ir.a)} ${ir.o} ${showOperand(ir.b)}`;
    case "un":
      return `${ir.dst} = ${ir.o}${showOperand(ir.a)}`;
    case "print":
      return `print ${showOperand(ir.a)}`;
    case "label":
      return `${ir.name}:`;
    case "goto":
      return `goto ${ir.label}`;
    case "iffalse":
      return `ifFalse ${showOperand(ir.a)} goto ${ir.label}`;
  }
}

// ------------------------------------------------------------------ optimiser
function fold(o: string, a: number | boolean, b: number | boolean): number | boolean | undefined {
  const x = a as number, y = b as number;
  switch (o) {
    case "+": return x + y;
    case "-": return x - y;
    case "*": return x * y;
    case "/": return y === 0 ? undefined : Math.trunc(x / y);
    case "%": return y === 0 ? undefined : x % y;
    case "<": return x < y;
    case ">": return x > y;
    case "<=": return x <= y;
    case ">=": return x >= y;
    case "==": return a === b;
    case "!=": return a !== b;
    case "&&": return (a as boolean) && (b as boolean);
    case "||": return (a as boolean) || (b as boolean);
  }
  return undefined;
}

export interface OptReport {
  ir: IR[];
  log: string[];
}

/**
 * Constant folding + constant propagation inside basic blocks, algebraic simplification,
 * branch folding and dead-temporary elimination. Variables changed inside loops are never
 * treated as constants across labels (propagation resets at every label).
 */
export function optimize(input: IR[]): OptReport {
  const log: string[] = [];
  let ir = input.map((x) => ({ ...x })) as IR[];
  for (let pass = 0; pass < 4; pass++) {
    const consts = new Map<string, number | boolean>();
    const val = (o: Operand): Operand => (typeof o === "string" && consts.has(o) ? consts.get(o)! : o);
    const next: IR[] = [];
    for (const ins of ir) {
      if (ins.op === "label") {
        consts.clear();
        next.push(ins);
        continue;
      }
      if (ins.op === "bin") {
        const a = val(ins.a), b = val(ins.b);
        if (typeof a !== "string" && typeof b !== "string") {
          const r = fold(ins.o, a, b);
          if (r !== undefined) {
            log.push(`fold: ${irText(ins)}  →  ${ins.dst} = ${r}`);
            consts.set(ins.dst, r);
            next.push({ op: "assign", dst: ins.dst, src: r });
            continue;
          }
        }
        if (ins.o === "*" && (a === 1 || b === 1)) {
          log.push(`simplify: ${irText(ins)}  →  ${ins.dst} = ${a === 1 ? b : a}`);
          next.push({ op: "assign", dst: ins.dst, src: a === 1 ? b : a });
          consts.delete(ins.dst);
          continue;
        }
        if (ins.o === "+" && (a === 0 || b === 0)) {
          log.push(`simplify: ${irText(ins)}  →  ${ins.dst} = ${a === 0 ? b : a}`);
          next.push({ op: "assign", dst: ins.dst, src: a === 0 ? b : a });
          consts.delete(ins.dst);
          continue;
        }
        consts.delete(ins.dst);
        next.push({ ...ins, a, b });
        continue;
      }
      if (ins.op === "un") {
        const a = val(ins.a);
        if (typeof a !== "string") {
          const r = ins.o === "-" ? -(a as number) : !(a as boolean);
          log.push(`fold: ${irText(ins)}  →  ${ins.dst} = ${r}`);
          consts.set(ins.dst, r);
          next.push({ op: "assign", dst: ins.dst, src: r });
          continue;
        }
        consts.delete(ins.dst);
        next.push({ ...ins, a });
        continue;
      }
      if (ins.op === "assign") {
        const s = val(ins.src);
        if (typeof s !== "string") consts.set(ins.dst, s);
        else consts.delete(ins.dst);
        next.push({ ...ins, src: s });
        continue;
      }
      if (ins.op === "print") {
        next.push({ ...ins, a: val(ins.a) });
        continue;
      }
      if (ins.op === "iffalse") {
        const a = val(ins.a);
        if (a === true) {
          log.push(`branch: ${irText(ins)} is never taken → removed`);
          continue;
        }
        if (a === false) {
          log.push(`branch: ${irText(ins)} is always taken → goto ${ins.label}`);
          next.push({ op: "goto", label: ins.label });
          consts.clear();
          continue;
        }
        next.push({ ...ins, a });
        continue;
      }
      next.push(ins);
      if (ins.op === "goto") consts.clear();
    }
    // unreachable code after an unconditional goto (until the next label)
    const reach: IR[] = [];
    let dead = false;
    for (const ins of next) {
      if (ins.op === "label") dead = false;
      if (dead) {
        log.push(`unreachable: ${irText(ins)} removed`);
        continue;
      }
      reach.push(ins);
      if (ins.op === "goto") dead = true;
    }
    // dead temporaries: tN written but never read
    const used = new Set<string>();
    for (const ins of reach) {
      const reads = ins.op === "bin" ? [ins.a, ins.b] : ins.op === "un" ? [ins.a] : ins.op === "assign" ? [ins.src] : ins.op === "print" ? [ins.a] : ins.op === "iffalse" ? [ins.a] : [];
      for (const r of reads) if (typeof r === "string") used.add(r);
    }
    const before = reach.length;
    ir = reach.filter((ins) => {
      const dst = ins.op === "assign" || ins.op === "bin" || ins.op === "un" ? ins.dst : null;
      if (dst && /^t\d+$/.test(dst) && !used.has(dst)) {
        log.push(`dead temp: ${irText(ins)} removed`);
        return false;
      }
      return true;
    });
    // jump to the label right after it
    ir = ir.filter((ins, i) => !(ins.op === "goto" && ir[i + 1]?.op === "label" && (ir[i + 1] as { name: string }).name === ins.label) || (log.push(`jump: goto ${ins.label} to the next line removed`), false));
    if (ir.length === before && pass > 0) break;
  }
  return { ir, log };
}

// ------------------------------------------------------------------ code generation (stack VM)
export type Instr = { op: "PUSH"; arg: number | boolean } | { op: "LOAD" | "STORE"; arg: string } | { op: "JMP" | "JMPF"; arg: number } | { op: "ADD" | "SUB" | "MUL" | "DIV" | "MOD" | "LT" | "GT" | "LE" | "GE" | "EQ" | "NE" | "AND" | "OR" | "NEG" | "NOT" | "PRINT" | "HALT" };

const BIN: Record<string, Instr["op"]> = { "+": "ADD", "-": "SUB", "*": "MUL", "/": "DIV", "%": "MOD", "<": "LT", ">": "GT", "<=": "LE", ">=": "GE", "==": "EQ", "!=": "NE", "&&": "AND", "||": "OR" };

export function codegen(ir: IR[]): Instr[] {
  const code: Instr[] = [];
  const labels = new Map<string, number>();
  const fix: { at: number; label: string }[] = [];
  const push = (o: Operand) => code.push(typeof o === "string" ? { op: "LOAD", arg: o } : { op: "PUSH", arg: o });
  for (const ins of ir) {
    switch (ins.op) {
      case "label":
        labels.set(ins.name, code.length);
        break;
      case "assign":
        push(ins.src);
        code.push({ op: "STORE", arg: ins.dst });
        break;
      case "bin":
        push(ins.a);
        push(ins.b);
        code.push({ op: BIN[ins.o] } as Instr);
        code.push({ op: "STORE", arg: ins.dst });
        break;
      case "un":
        push(ins.a);
        code.push({ op: ins.o === "-" ? "NEG" : "NOT" });
        code.push({ op: "STORE", arg: ins.dst });
        break;
      case "print":
        push(ins.a);
        code.push({ op: "PRINT" });
        break;
      case "goto":
        fix.push({ at: code.length, label: ins.label });
        code.push({ op: "JMP", arg: -1 });
        break;
      case "iffalse":
        push(ins.a);
        fix.push({ at: code.length, label: ins.label });
        code.push({ op: "JMPF", arg: -1 });
        break;
    }
  }
  code.push({ op: "HALT" });
  for (const f of fix) (code[f.at] as { arg: number }).arg = labels.get(f.label) ?? code.length - 1;
  return code;
}

export const instrText = (x: Instr) => ("arg" in x ? `${x.op} ${x.arg}` : x.op);

const OPCODES: Record<Instr["op"], number> = { PUSH: 0x01, LOAD: 0x02, STORE: 0x03, ADD: 0x10, SUB: 0x11, MUL: 0x12, DIV: 0x13, MOD: 0x14, NEG: 0x15, LT: 0x20, GT: 0x21, LE: 0x22, GE: 0x23, EQ: 0x24, NE: 0x25, AND: 0x26, OR: 0x27, NOT: 0x28, JMP: 0x30, JMPF: 0x31, PRINT: 0x40, HALT: 0xff };

/** Byte encoding: opcode, then a 16-bit operand (constant value, slot number or jump target). */
export function assemble(code: Instr[]): { bytes: number[]; slots: string[] } {
  const slots: string[] = [];
  const slot = (n: string) => (slots.includes(n) ? slots.indexOf(n) : slots.push(n) - 1);
  const bytes: number[] = [];
  for (const x of code) {
    bytes.push(OPCODES[x.op]);
    if (!("arg" in x)) continue;
    const v = typeof x.arg === "string" ? slot(x.arg) : typeof x.arg === "boolean" ? (x.arg ? 1 : 0) : x.arg;
    const u = v & 0xffff;
    bytes.push((u >> 8) & 0xff, u & 0xff);
  }
  return { bytes, slots };
}

export interface VMResult {
  output: string[];
  steps: number;
  vars: Record<string, number | boolean>;
}

export function execute(code: Instr[], maxSteps = 100_000): VMResult {
  const stack: (number | boolean)[] = [];
  const vars: Record<string, number | boolean> = {};
  const output: string[] = [];
  let pc = 0, steps = 0;
  const pop = () => stack.pop()!;
  while (pc < code.length) {
    if (++steps > maxSteps) throw new CompileError("runtime", `Stopped after ${maxSteps} instructions (endless loop?)`, 0, 0);
    const x = code[pc++];
    switch (x.op) {
      case "PUSH": stack.push(x.arg); break;
      case "LOAD": stack.push(vars[x.arg]); break;
      case "STORE": vars[x.arg] = pop(); break;
      case "PRINT": output.push(String(pop())); break;
      case "JMP": pc = x.arg; break;
      case "JMPF": if (pop() === false) pc = x.arg; break;
      case "NEG": stack.push(-(pop() as number)); break;
      case "NOT": stack.push(!pop()); break;
      case "HALT": pc = code.length; break;
      default: {
        const b = pop(), a = pop();
        const opMap: Record<string, string> = { ADD: "+", SUB: "-", MUL: "*", DIV: "/", MOD: "%", LT: "<", GT: ">", LE: "<=", GE: ">=", EQ: "==", NE: "!=", AND: "&&", OR: "||" };
        if ((x.op === "DIV" || x.op === "MOD") && b === 0) throw new CompileError("runtime", "Division by zero", 0, 0);
        stack.push(fold(opMap[x.op], a, b)!);
      }
    }
  }
  const visible = Object.fromEntries(Object.entries(vars).filter(([k]) => !/^t\d+$/.test(k)));
  return { output, steps, vars: visible };
}

export interface Compilation {
  tokens: Token[];
  ast?: Program;
  sem?: SemanticInfo;
  ir?: IR[];
  opt?: OptReport;
  code?: Instr[];
  machine?: ReturnType<typeof assemble>;
  run?: VMResult;
  error?: CompileError;
}

/** Runs the full pipeline and stops at the first stage that fails. */
export function compile(src: string): Compilation {
  const c: Compilation = { tokens: [] };
  try {
    c.tokens = lex(src);
    c.ast = parse(c.tokens);
    c.sem = analyze(c.ast);
    c.ir = toIR(c.ast);
    c.opt = optimize(c.ir);
    c.code = codegen(c.opt.ir);
    c.machine = assemble(c.code);
    c.run = execute(c.code);
  } catch (e) {
    if (e instanceof CompileError) c.error = e;
    else throw e;
  }
  return c;
}
