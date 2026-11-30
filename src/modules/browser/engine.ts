// Pure helpers for the "Inside the Browser" lab: an HTML tokenizer, a CSS parser with
// specificity, and the cascade used to build the render tree. The real DOM comes from
// DOMParser and real layout from an isolated, script-free iframe.

export interface HtmlToken {
  kind: "doctype" | "start" | "end" | "text" | "comment";
  text: string;
  name?: string;
}

export function tokenizeHtml(src: string): HtmlToken[] {
  const out: HtmlToken[] = [];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>|[^<]+|</gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const t = m[0];
    if (t.startsWith("<!--")) out.push({ kind: "comment", text: t });
    else if (/^<!doctype/i.test(t)) out.push({ kind: "doctype", text: t });
    else if (t.startsWith("</")) out.push({ kind: "end", text: t, name: m[1]?.toLowerCase() });
    else if (t.startsWith("<") && m[1]) out.push({ kind: "start", text: t, name: m[1].toLowerCase() });
    else if (t.trim()) out.push({ kind: "text", text: t.trim().length > 40 ? `${t.trim().slice(0, 37)}…` : t.trim() });
  }
  return out;
}

export interface CssDecl {
  prop: string;
  value: string;
  important: boolean;
}
export interface CssRule {
  selector: string;
  specificity: [number, number, number];
  decls: CssDecl[];
  order: number;
  media?: string;
}

/** Specificity (a, b, c): ids, classes/attributes/pseudo-classes, elements/pseudo-elements. */
export function specificity(sel: string): [number, number, number] {
  const s = sel.replace(/:not\(([^)]*)\)/g, " $1").replace(/"[^"]*"|'[^']*'/g, "");
  const a = (s.match(/#[\w-]+/g) ?? []).length;
  const b = (s.match(/\.[\w-]+|\[[^\]]*\]|(?<!:):(?!:)[\w-]+/g) ?? []).length;
  const c = (s.match(/(^|[\s>+~(])[a-zA-Z][\w-]*|::[\w-]+/g) ?? []).length;
  return [a, b, c];
}

export function parseCss(src: string): { rules: CssRule[]; errors: string[] } {
  const rules: CssRule[] = [];
  const errors: string[] = [];
  const text = src.replace(/\/\*[\s\S]*?\*\//g, "");
  let order = 0;
  const parseBlock = (body: string, media?: string, base = 0) => {
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body))) {
      const selectorList = m[1].trim();
      if (!selectorList) continue;
      const decls: CssDecl[] = [];
      for (const part of m[2].split(";")) {
        const p = part.trim();
        if (!p) continue;
        const i = p.indexOf(":");
        if (i < 1) {
          errors.push(`"${p}" — missing ':'`);
          continue;
        }
        const raw = p.slice(i + 1).trim();
        decls.push({ prop: p.slice(0, i).trim().toLowerCase(), value: raw.replace(/\s*!important$/i, ""), important: /!important$/i.test(raw) });
      }
      for (const sel of selectorList.split(",").map((x) => x.trim()).filter(Boolean)) rules.push({ selector: sel, specificity: specificity(sel), decls, order: (base + m.index + (m[1].length - m[1].trimStart().length)) * 100 + order++, media });
    }
  };
  // pull out @media blocks, parse their inner rules separately
  let rest = text;
  const mediaRe = /@media([^{]+)\{((?:[^{}]*\{[^{}]*\})*[^{}]*)\}/g;
  let mm: RegExpExecArray | null;
  while ((mm = mediaRe.exec(text))) {
    parseBlock(mm[2], mm[1].trim(), mm.index + mm[0].indexOf("{") + 1);
    rest = rest.replace(mm[0], " ".repeat(mm[0].length));
  }
  parseBlock(rest);
  const open = (text.match(/\{/g) ?? []).length, close = (text.match(/\}/g) ?? []).length;
  if (open !== close) errors.push(`unbalanced braces: ${open} '{' vs ${close} '}'`);
  rules.sort((x, y) => x.order - y.order).forEach((r, i) => (r.order = i));
  return { rules, errors };
}

export const cmpSpec = (a: [number, number, number], b: [number, number, number]) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** The winning declarations for one element (cascade: !important, specificity, source order). */
export function cascade(matches: CssRule[]): Record<string, { value: string; from: string }> {
  const out: Record<string, { value: string; from: string; imp: boolean; spec: [number, number, number]; order: number }> = {};
  for (const r of matches)
    for (const d of r.decls) {
      const cur = out[d.prop];
      const wins = !cur || (d.important && !cur.imp) || (d.important === cur.imp && (cmpSpec(r.specificity, cur.spec) > 0 || (cmpSpec(r.specificity, cur.spec) === 0 && r.order >= cur.order)));
      if (wins) out[d.prop] = { value: d.value, from: r.selector, imp: d.important, spec: r.specificity, order: r.order };
    }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { value: v.value, from: v.from }]));
}

/** Instrumentation injected into the script sandbox: reports the event loop to the parent. */
export const LOOP_PROBE = `<script>
(function(){
  var seq = 0; var post = function(m){ try { parent.postMessage(Object.assign({ __loop: true }, m), "*"); } catch(e){} };
  var label = function(fn){ var s = String(fn).replace(/\\s+/g, " "); return s.length > 48 ? s.slice(0, 45) + "…" : s; };
  var origLog = console.log.bind(console);
  ["log","info","warn","error"].forEach(function(k){ var o = console[k].bind(console); console[k] = function(){ var a = [].slice.call(arguments).map(function(x){ try { return typeof x === "object" ? JSON.stringify(x) : String(x); } catch(e) { return String(x); } }).join(" "); post({ t: "log", text: a, level: k }); o.apply(null, arguments); }; });
  var st = window.setTimeout;
  window.setTimeout = function(fn, ms){ var id = ++seq; post({ t: "schedule", kind: "macro", id: id, label: "setTimeout(" + (ms||0) + "ms): " + label(fn) }); return st(function(){ post({ t: "run", kind: "macro", id: id }); try { fn(); } finally { post({ t: "done", id: id }); } }, ms); };
  var qm = window.queueMicrotask;
  window.queueMicrotask = function(fn){ var id = ++seq; post({ t: "schedule", kind: "micro", id: id, label: "queueMicrotask: " + label(fn) }); qm(function(){ post({ t: "run", kind: "micro", id: id }); try { fn(); } finally { post({ t: "done", id: id }); } }); };
  var then = Promise.prototype.then;
  Promise.prototype.then = function(a, b){ var id = ++seq; post({ t: "schedule", kind: "micro", id: id, label: "promise.then: " + label(a || b) }); var wrap = function(f){ return typeof f === "function" ? function(v){ post({ t: "run", kind: "micro", id: id }); try { return f(v); } finally { post({ t: "done", id: id }); } } : f; }; return then.call(this, wrap(a), wrap(b)); };
  var raf = window.requestAnimationFrame;
  window.requestAnimationFrame = function(fn){ var id = ++seq; post({ t: "schedule", kind: "raf", id: id, label: "requestAnimationFrame: " + label(fn) }); return raf(function(ts){ post({ t: "run", kind: "raf", id: id }); try { fn(ts); } finally { post({ t: "done", id: id }); } }); };
  window.addEventListener("error", function(e){ post({ t: "log", level: "error", text: (e.message || "Error") + (e.lineno ? " (line " + e.lineno + ")" : "") }); });
  post({ t: "sync" });
})();
<\/script>`;

export interface LoopEvent {
  t: "sync" | "log" | "schedule" | "run" | "done" | "end-sync";
  kind?: "macro" | "micro" | "raf";
  id?: number;
  label?: string;
  text?: string;
  level?: string;
}

export interface LoopFrame {
  stack: string[];
  micro: { id: number; label: string }[];
  macro: { id: number; label: string }[];
  raf: { id: number; label: string }[];
  console: string[];
  note: "sync" | "schedule-micro" | "schedule-macro" | "schedule-raf" | "run-micro" | "run-macro" | "run-raf" | "log" | "idle";
}

/** Replays recorded loop events into frames (stack, queues, console) for the step player. */
export function replayLoop(events: LoopEvent[]): LoopFrame[] {
  const micro: LoopFrame["micro"] = [], macro: LoopFrame["macro"] = [], raf: LoopFrame["raf"] = [], con: string[] = [];
  const labels = new Map<number, string>();
  let stack: string[] = [];
  const frames: LoopFrame[] = [];
  const snap = (note: LoopFrame["note"]) => frames.push({ stack: [...stack], micro: [...micro], macro: [...macro], raf: [...raf], console: [...con], note });
  for (const e of events) {
    if (e.t === "sync") {
      stack = ["main script"];
      snap("sync");
    } else if (e.t === "end-sync") {
      stack = [];
      snap("idle");
    } else if (e.t === "log") {
      con.push(e.text ?? "");
      snap("log");
    } else if (e.t === "schedule" && e.id !== undefined) {
      labels.set(e.id, e.label ?? "");
      (e.kind === "micro" ? micro : e.kind === "raf" ? raf : macro).push({ id: e.id, label: e.label ?? "" });
      snap(e.kind === "micro" ? "schedule-micro" : e.kind === "raf" ? "schedule-raf" : "schedule-macro");
    } else if (e.t === "run" && e.id !== undefined) {
      const q = e.kind === "micro" ? micro : e.kind === "raf" ? raf : macro;
      const i = q.findIndex((x) => x.id === e.id);
      if (i >= 0) q.splice(i, 1);
      stack = [labels.get(e.id) ?? "task"];
      snap(e.kind === "micro" ? "run-micro" : e.kind === "raf" ? "run-raf" : "run-macro");
    } else if (e.t === "done") {
      stack = [];
    }
  }
  if (!frames.length || frames[frames.length - 1].stack.length) {
    stack = [];
    snap("idle");
  }
  return frames;
}
