import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(__dirname, "..", "..", "..");
const tauriDir = join(root, "src-tauri");
const conf = JSON.parse(readFileSync(join(tauriDir, "tauri.conf.json"), "utf8"));

/** Sizes stored in a Windows .ico directory (0 in the header means 256). */
function icoSizes(file: string): number[] {
  const b = readFileSync(file);
  expect(b.readUInt16LE(0)).toBe(0);
  expect(b.readUInt16LE(2)).toBe(1);
  const n = b.readUInt16LE(4);
  return Array.from({ length: n }, (_, i) => b[6 + i * 16] || 256);
}

describe("brand assets", () => {
  it("every bundle icon and installer image in tauri.conf.json exists", () => {
    const files: string[] = [...conf.bundle.icon];
    const nsis = conf.bundle.windows.nsis;
    files.push(nsis.installerIcon, nsis.headerImage, nsis.sidebarImage);
    for (const f of files) expect(existsSync(join(tauriDir, f)), f).toBe(true);
  });

  it("the Windows icon carries hand-made small sizes and a 256 px layer", () => {
    const sizes = icoSizes(join(tauriDir, "icons", "icon.ico"));
    for (const s of [16, 24, 32, 48, 64, 256]) expect(sizes).toContain(s);
  });

  it("the favicon is shipped with the web build", () => {
    expect(icoSizes(join(root, "public", "favicon.ico"))).toEqual(expect.arrayContaining([16, 32]));
    expect(existsSync(join(root, "public", "favicon.svg"))).toBe(true);
  });

  it("NSIS bitmaps have the sizes the installer expects", () => {
    const dims = (f: string) => {
      const b = readFileSync(join(tauriDir, f));
      return [b.readInt32LE(18), Math.abs(b.readInt32LE(22))];
    };
    expect(dims(conf.bundle.windows.nsis.sidebarImage)).toEqual([164, 314]);
    expect(dims(conf.bundle.windows.nsis.headerImage)).toEqual([150, 57]);
  });
});
