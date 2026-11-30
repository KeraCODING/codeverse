// A small, reusable animation engine for programming education. An animation is a list of
// frames (pure data) built from a declarative spec; renderers draw a frame; the shared step
// player (play/pause/resume/reset/speed/step) moves between frames.
import type { L } from "../../content/types";
import { l } from "../../content/l";

export type AnimKind = "typing" | "terminal" | "flow" | "highlight" | "calls" | "database" | "api" | "git" | "error" | "build";

export interface Frame {
  note: L;
  /** typing / highlight / error: visible code and highlighted ranges */
  code?: string;
  caret?: boolean;
  marks?: { line: number; from?: number; to?: number; kind: "hi" | "err" | "ok" }[];
  errorText?: string;
  /** terminal */
  term?: { kind: "cmd" | "out" | "err"; text: string }[];
  /** flow / database / api: which node is active, which edge carries a packet */
  active?: string[];
  packet?: { from: string; to: string; label: string; back?: boolean };
  log?: string[];
  /** function calls */
  stack?: { fn: string; args: string; ret?: string }[];
  /** git */
  git?: { commits: { id: string; branch: string; parents: string[]; msg: string }[]; heads: Record<string, string>; head: string };
  /** build */
  stages?: { name: string; state: "wait" | "run" | "ok" | "fail"; pct: number; detail?: string }[];
}

export interface Diagram {
  nodes: { id: string; label: string; x: number; y: number; info: L; shape?: "box" | "db" | "round" | "diamond" }[];
  edges: { from: string; to: string; label?: string }[];
  w: number;
  h: number;
}

export interface Animation {
  id: string;
  kind: AnimKind;
  title: L;
  summary: L;
  frames: Frame[];
  diagram?: Diagram;
  lang?: string;
}

// ------------------------------------------------------------------ builders
/** Typing: code appears line by line (or character by character for short code). */
export function typing(code: string, mode: "line" | "char", notes: Record<number, L> = {}): Frame[] {
  const frames: Frame[] = [{ code: "", caret: true, note: l("Boş redaktor.", "An empty editor.") }];
  if (mode === "char") {
    for (let i = 1; i <= code.length; i++) {
      const line = code.slice(0, i).split("\n").length - 1;
      frames.push({ code: code.slice(0, i), caret: true, note: notes[line] ?? frames[frames.length - 1].note });
    }
  } else {
    const lines = code.split("\n");
    for (let i = 1; i <= lines.length; i++) frames.push({ code: lines.slice(0, i).join("\n"), caret: true, marks: [{ line: i - 1, kind: "hi" }], note: notes[i - 1] ?? l(`${i}-ci sətir yazıldı.`, `Line ${i} typed.`) });
  }
  frames.push({ code, caret: false, note: l("Kod hazırdır.", "The code is ready.") });
  return frames;
}

/** Terminal: each command is typed, then its output lines appear one by one. */
export function terminal(session: { cmd: string; out: string[]; err?: boolean; note: L }[]): Frame[] {
  const shown: NonNullable<Frame["term"]> = [];
  const frames: Frame[] = [{ term: [], note: l("Terminal açıqdır.", "The terminal is open.") }];
  for (const s of session) {
    for (let i = 1; i <= s.cmd.length; i += Math.max(1, Math.ceil(s.cmd.length / 8))) frames.push({ term: [...shown, { kind: "cmd", text: s.cmd.slice(0, i) }], note: s.note });
    shown.push({ kind: "cmd", text: s.cmd });
    frames.push({ term: [...shown], note: s.note });
    for (const o of s.out) {
      shown.push({ kind: s.err ? "err" : "out", text: o });
      frames.push({ term: [...shown], note: s.note });
    }
  }
  return frames;
}

/** Flow / network animations: a path of hops, each moving a labelled packet along an edge. */
export function hops(path: { from: string; to: string; label: string; back?: boolean; note: L; log?: string }[]): Frame[] {
  const log: string[] = [];
  const frames: Frame[] = [];
  for (const h of path) {
    frames.push({ active: [h.from], packet: { from: h.from, to: h.to, label: h.label, back: h.back }, note: h.note, log: [...log] });
    if (h.log) log.push(h.log);
    frames.push({ active: [h.to], note: h.note, log: [...log] });
  }
  return frames;
}

/** Syntax highlight: each step highlights a token range with an explanation. */
export function highlights(code: string, steps: { find: string; nth?: number; kind?: "hi" | "err" | "ok"; note: L }[]): Frame[] {
  const lines = code.split("\n");
  return steps.map((s) => {
    let seen = 0;
    for (let li = 0; li < lines.length; li++) {
      let from = lines[li].indexOf(s.find);
      while (from >= 0) {
        if (seen === (s.nth ?? 0)) return { code, note: s.note, marks: [{ line: li, from, to: from + s.find.length, kind: s.kind ?? "hi" }] };
        seen++;
        from = lines[li].indexOf(s.find, from + 1);
      }
    }
    return { code, note: s.note };
  });
}

/** Build pipeline: stages progress one after another. */
export function build(stages: { name: string; detail: string; note: L; fail?: boolean }[]): Frame[] {
  const state = stages.map((s) => ({ name: s.name, state: "wait" as const, pct: 0, detail: "" }));
  const frames: Frame[] = [{ stages: state.map((x) => ({ ...x })), note: l("Build başlamağa hazırdır.", "The build is ready to start.") }];
  type St = NonNullable<Frame["stages"]>[number];
  const cur: St[] = state.map((x) => ({ ...x }));
  for (let i = 0; i < stages.length; i++) {
    for (const pct of [25, 60, 100]) {
      cur[i] = { name: stages[i].name, state: pct < 100 ? "run" : stages[i].fail ? "fail" : "ok", pct, detail: stages[i].detail };
      frames.push({ stages: cur.map((x) => ({ ...x })), note: stages[i].note });
    }
    if (stages[i].fail) break;
  }
  return frames;
}
