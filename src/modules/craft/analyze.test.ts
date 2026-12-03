import { describe, expect, it } from "vitest";
import { study } from "./analyze";

describe("Reverse Engineering Studio · study", () => {
  it("identifies languages, dependencies, technologies and entry points from real files", () => {
    const r = study([
      { path: "package.json", size: 100, text: '{"dependencies":{"react":"^19","three":"^0.1"},"devDependencies":{"vite":"^7"}}' },
      { path: "src/main.tsx", size: 50, text: "a\nb\nc" },
      { path: "src/App.tsx", size: 50, text: "x" },
      { path: "server/main.rs", size: 10, text: "fn main(){}" },
      { path: "Cargo.toml", size: 10, text: '[package]\nname = "x"\n[dependencies]\nserde = "1"\n' },
    ]);
    expect(r.languages[0]).toEqual({ lang: "TypeScript", files: 2, lines: 4 });
    expect(r.findings.map((f) => f.what)).toEqual(expect.arrayContaining(["React", "Vite", "Three.js", "Rust (Cargo)", "No automated tests found"]));
    expect(r.dependencies.find((d) => d.source === "Cargo.toml")?.names).toEqual(["serde"]);
    expect(r.entryPoints).toEqual(expect.arrayContaining(["src/main.tsx", "server/main.rs"]));
  });
});
