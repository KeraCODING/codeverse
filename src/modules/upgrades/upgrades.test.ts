import { describe, expect, it } from "vitest";
import { baseVersion, bumpOf, command, latestFrom, parseManifest, registryUrl } from "./upgrades";

describe("upgrade theater", () => {
  it("reads versions and classifies the bump (0.x minor counts as breaking)", () => {
    expect([baseVersion("^1.2.3"), baseVersion("~0.4"), baseVersion(">=2,<3"), baseVersion("latest")]).toEqual(["1.2.3", "0.4", "2", null]);
    expect([bumpOf("1.2.3", "2.0.0"), bumpOf("1.2.3", "1.3.0"), bumpOf("1.2.3", "1.2.4"), bumpOf("1.2.3", "1.2.3"), bumpOf("0.4", "0.5.1"), bumpOf(null, "1")]).toEqual(["major", "minor", "patch", "same", "major", "unknown"]);
  });
  it("parses package.json, Cargo.toml, requirements.txt and go.mod", () => {
    expect(parseManifest("package.json", '{"dependencies":{"react":"^19.1.0","local":"file:../x"},"devDependencies":{"vite":"~6.0.0"}}').map((d) => [d.name, d.current, d.dev])).toEqual([["react", "19.1.0", false], ["vite", "6.0.0", true]]);
    expect(parseManifest("src-tauri/Cargo.toml", '[package]\nname="x"\n[dependencies]\nserde = "1.0"\ntokio = { version = "1.40", features = ["full"] }\n[dev-dependencies]\ntempfile = "3"').map((d) => [d.name, d.current, d.dev])).toEqual([["serde", "1.0", false], ["tokio", "1.40", false], ["tempfile", "3", true]]);
    expect(parseManifest("requirements.txt", "flask==3.0.0\nrequests>=2.31,<3\n# c\n-r base.txt\nnumpy").map((d) => [d.name, d.current])).toEqual([["flask", "3.0.0"], ["requests", "2.31"], ["numpy", null]]);
    expect(parseManifest("go.mod", "module x\n\nrequire (\n\tgithub.com/gin-gonic/gin v1.9.1\n)\nrequire golang.org/x/text v0.14.0").map((d) => [d.name, d.current])).toEqual([["github.com/gin-gonic/gin", "1.9.1"], ["golang.org/x/text", "0.14.0"]]);
  });
  it("builds registry URLs, reads answers and writes commands", () => {
    const d = parseManifest("package.json", '{"dependencies":{"@tauri-apps/api":"^2.1.0"}}')[0];
    expect(registryUrl(d)).toBe("https://registry.npmjs.org/@tauri-apps%2Fapi/latest");
    expect(latestFrom(d, { version: "2.13.0" })).toBe("2.13.0");
    expect(command(d, "2.13.0")).toBe("npm install @tauri-apps/api@^2.13.0");
    expect(latestFrom({ ...d, eco: "cargo" }, { crate: { max_stable_version: "1.2.0" } })).toBe("1.2.0");
  });
});
