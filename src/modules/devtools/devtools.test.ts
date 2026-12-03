import { describe, expect, it } from "vitest";
import { INSTALL_HELP, helpKey, loadRecent, rememberFolder, sortTools, visibleTools, type DevTool } from "./api";

const tool = (id: string, kind: DevTool["kind"], name: string, installed = true): DevTool => ({
  id, kind, name, installed, version: null, path: installed ? `C:\\${name}.exe` : null, opensDir: true, opensFiles: [], distro: null,
});

describe("Developer Tools", () => {
  const list = [
    tool("wsl:Ubuntu", "wsl", "Ubuntu"),
    tool("cmd", "shell", "Command Prompt"),
    tool("wsl:kali-missing", "wsl", "Kali Linux", false),
    tool("vs:abc", "ide", "Visual Studio Community 2022"),
    tool("vscode", "editor", "Visual Studio Code"),
    tool("wt", "terminal", "Windows Terminal", false),
  ];

  it("orders IDEs and editors first, installed before missing", () => {
    expect(sortTools(list).map((t) => t.id)).toEqual(["vs:abc", "vscode", "wt", "cmd", "wsl:Ubuntu", "wsl:kali-missing"]);
  });

  it("can hide missing tools", () => {
    expect(visibleTools(list, false).every((t) => t.installed)).toBe(true);
    expect(visibleTools(list, true)).toHaveLength(list.length);
  });

  it("offers official install help, Kali only when it is missing", () => {
    expect(helpKey(tool("vs:missing", "ide", "Visual Studio", false))).toBe("vs");
    expect(helpKey(tool("wsl:kali-missing", "wsl", "Kali Linux", false))).toBe("kali");
    expect(helpKey(tool("wsl:kali-linux", "wsl", "Kali Linux"))).toBeNull();
    for (const h of Object.values(INSTALL_HELP)) expect(h.url).toMatch(/^https:\/\//);
    expect(INSTALL_HELP.kali.command).toBe("wsl --install -d kali-linux");
  });

  it("remembers up to six recent folders, newest first, without duplicates", () => {
    let r: string[] = [];
    for (const d of ["C:\\a", "C:\\b", "C:\\a", "C:\\c", "C:\\d", "C:\\e", "C:\\f", "C:\\g"]) r = rememberFolder(r, d);
    expect(r).toHaveLength(6);
    expect(r[0]).toBe("C:\\g");
    expect(new Set(r).size).toBe(r.length);
    expect(loadRecent()).toEqual(r);
  });
});
