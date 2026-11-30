import { describe, expect, it } from "vitest";
import { analyze, dependencyTree, importsOf, layerOf, isAnalyzable } from "./analyzer";
import { SAMPLE_PROJECT } from "./sample";

describe("code architecture analyzer", () => {
  const a = analyze(SAMPLE_PROJECT);
  const f = (p: string) => a.files.find((x) => x.path === p)!;

  it("parses imports in several languages", () => {
    expect(importsOf("a.ts", 'import x from "./x";\nimport type { Y } from "../y";\nexport * from "./z";\nconst q = await import("./lazy");').sort()).toEqual(["../y", "./lazy", "./x", "./z"]);
    expect(importsOf("m.py", "import os, sys as s\nfrom .utils import x\nfrom pkg.mod import y").sort()).toEqual([".utils:x", "os", "pkg.mod:y", "sys"]);
    expect(importsOf("main.go", 'import (\n  "fmt"\n  "example.com/app/store"\n)')).toEqual(["fmt", "example.com/app/store"]);
    expect(importsOf("x.c", '#include <stdio.h>\n#include "list.h"')).toEqual(["list.h"]);
  });

  it("resolves project files and counts external packages", () => {
    expect(f("src/App.tsx").imports.sort()).toEqual(["src/components/Cart.tsx", "src/components/ProductList.tsx", "src/hooks/useCart.ts"]);
    expect(f("src/main.tsx").imports).toContain("src/styles/app.css");
    expect(f("server/index.js").imports.sort()).toEqual(["server/middleware/logger.js", "server/routes/products.js"]);
    expect(f("worker/jobs/resize.py").imports).toEqual(["worker/utils/paths.py"]);
    expect(f("worker/app.py").imports.sort()).toEqual(["worker/jobs/resize.py", "worker/settings.py"]);
    expect(a.externals.map((x) => x.name)).toEqual(expect.arrayContaining(["react", "express", "pg", "redis", "PIL", "react-dom"]));
    expect(a.kind).toEqual(expect.arrayContaining(["frontend", "backend", "full-stack"]));
  });

  it("finds the circular dependency between Cart and useCart", () => {
    expect(a.cycles.map((c) => c.sort())).toContainEqual(["src/components/Cart.tsx", "src/hooks/useCart.ts"]);
  });

  it("classifies layers and symbols", () => {
    expect(layerOf("src/components/Cart.tsx")).toBe("presentation");
    expect(layerOf("src/services/api.ts")).toBe("application");
    expect(layerOf("src/models/product.ts")).toBe("domain");
    expect(layerOf("server/db/pool.js")).toBe("data");
    expect(layerOf("src/utils/format.ts")).toBe("infrastructure");
    expect(layerOf("src/components/Cart.test.tsx")).toBe("tests");
    expect(f("src/components/ProductCard.tsx").symbols).toContainEqual({ kind: "component", name: "ProductCard" });
    expect(f("src/models/product.ts").symbols).toContainEqual({ kind: "interface", name: "Product" });
    expect(isAnalyzable("node_modules/react/index.js")).toBe(false);
  });

  it("builds a cycle-safe dependency tree", () => {
    const tree = dependencyTree(a, "src/main.tsx");
    expect(tree[0]).toEqual({ path: "src/main.tsx", depth: 0, repeat: false });
    expect(tree.some((x) => x.repeat)).toBe(true);
  });
});
