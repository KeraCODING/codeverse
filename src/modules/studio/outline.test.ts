import { describe, expect, it } from "vitest";
import { fuzzyScore, outline, symbolPath } from "./outline";
import { formatCode } from "./format";

describe("outline", () => {
  it("finds TypeScript classes, functions, arrow functions and methods", () => {
    const src = `export class Store {\n  constructor() {}\n  async load(id: string): Promise<void> {\n  }\n}\nexport function main() {}\nconst add = (a: number) => a + 1;\ninterface User { id: string }\nif (x) {\n}`;
    const s = outline(src, "typescript");
    expect(s.map((x) => [x.name, x.kind])).toEqual([["Store", "class"], ["constructor", "method"], ["load", "method"], ["main", "function"], ["add", "function"], ["User", "type"]]);
    expect(symbolPath(s, 4).map((x) => x.name)).toEqual(["Store", "load"]);
  });
  it("handles Python, Rust, Go, C# and Markdown", () => {
    expect(outline("class A:\n    def run(self):\n        pass\ndef main():\n    pass", "python").map((x) => x.name)).toEqual(["A", "run", "main"]);
    expect(outline("pub struct App;\nimpl App {\n    pub fn new() -> Self { App }\n}\nfn main() {}", "rust").map((x) => x.name)).toEqual(["App", "App", "new", "main"]);
    expect(outline("type Server struct {}\nfunc (s *Server) Run() {}\nfunc main() {}", "go").map((x) => x.name)).toEqual(["Server", "Run", "main"]);
    expect(outline("public class Program {\n    public static void Main(string[] args) {\n    }\n}", "csharp").map((x) => x.name)).toEqual(["Program", "Main"]);
    expect(outline("# Title\n```\n# not a heading\n```\n## Part", "markdown").map((x) => [x.name, x.depth])).toEqual([["Title", 0], ["Part", 1]]);
  });
  it("skips comments and control flow", () => {
    expect(outline("// function fake() {}\n/*\nclass Nope {}\n*/\nwhile (x) {\n}", "javascript")).toEqual([]);
  });
});

describe("fuzzyScore", () => {
  it("matches characters in order and prefers file-name hits", () => {
    expect(fuzzyScore("stp", "src/modules/studio/StudioPage.tsx")).toBeGreaterThan(0);
    expect(fuzzyScore("xyz", "src/app.ts")).toBe(-1);
    expect(fuzzyScore("app", "src/App.tsx")).toBeGreaterThan(fuzzyScore("app", "src/apistudio/http/page.ts"));
  });
});

describe("formatCode", () => {
  it("formats JSON and TypeScript offline, and refuses unknown languages", async () => {
    expect(await formatCode('{"a":1,"b":[1,2]}', "json", "x.json", 2)).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}\n');
    expect(await formatCode("const  x={a:1}", "typescript", "a.ts", 2)).toBe("const x = { a: 1 };\n");
    expect(await formatCode("fn main(){}", "rust", "a.rs", 4)).toBeNull();
  });
});
