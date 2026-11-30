import { describe, expect, it } from "vitest";
import { cascade, parseCss, replayLoop, specificity, tokenizeHtml } from "./engine";

describe("Inside the Browser engines", () => {
  it("tokenizes HTML", () => {
    const t = tokenizeHtml('<!doctype html><p class="a">Hi <b>there</b></p><!-- c -->');
    expect(t.map((x) => x.kind)).toEqual(["doctype", "start", "text", "start", "text", "end", "end", "comment"]);
  });

  it("computes specificity", () => {
    expect(specificity("p")).toEqual([0, 0, 1]);
    expect(specificity(".lead")).toEqual([0, 1, 0]);
    expect(specificity("#title")).toEqual([1, 0, 0]);
    expect(specificity("main p.lead:hover")).toEqual([0, 2, 2]);
    expect(specificity("a[href]::before")).toEqual([0, 1, 2]);
  });

  it("parses rules, media blocks and reports errors", () => {
    const r = parseCss("p, .x { color: red; margin:0 }\n@media (max-width: 600px) { p { color: blue } }\nh1 { oops }");
    expect(r.rules.map((x) => x.selector)).toEqual(["p", ".x", "p", "h1"]);
    expect(r.rules.find((x) => x.media)?.media).toBe("(max-width: 600px)");
    expect(r.errors.length).toBe(1);
  });

  it("applies the cascade: importance, specificity, source order", () => {
    const { rules } = parseCss("p { color: red }\n.lead { color: green }\np { color: blue }\np { font-weight: bold !important }\n.lead { font-weight: normal }");
    const res = cascade(rules);
    expect(res.color.value).toBe("green");
    expect(res["font-weight"].value).toBe("bold");
    const { rules: r2 } = parseCss("p { color: red }\np { color: blue }");
    expect(cascade(r2).color.value).toBe("blue");
  });

  it("replays the event loop: sync first, then microtasks, then tasks", () => {
    const frames = replayLoop([
      { t: "sync" },
      { t: "log", text: "1" },
      { t: "schedule", kind: "macro", id: 1, label: "timeout" },
      { t: "schedule", kind: "micro", id: 2, label: "then" },
      { t: "log", text: "2" },
      { t: "end-sync" },
      { t: "run", kind: "micro", id: 2 },
      { t: "log", text: "3" },
      { t: "done", id: 2 },
      { t: "run", kind: "macro", id: 1 },
      { t: "log", text: "4" },
      { t: "done", id: 1 },
    ]);
    const end = frames.at(-1)!;
    expect(end.console).toEqual(["1", "2", "3", "4"]);
    expect(end.micro).toEqual([]);
    expect(end.macro).toEqual([]);
    const afterSync = frames.find((f) => f.note === "idle")!;
    expect(afterSync.micro.length).toBe(1);
    expect(afterSync.macro.length).toBe(1);
  });
});
