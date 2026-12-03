// Ghost Agents: a goal is planned into steps by one role, each step is carried out by the role that
// fits it, and an optional reviewer checks the result. Every call goes through the same backend
// as Ghost Mentor (Ollama / OpenAI-compatible locally, or an API key from the OS credential store).
// Agents never write files or run commands on their own: their output is text the user can copy
// or save explicitly.
import { useSyncExternalStore } from "react";
import { channel, invoke, isTauri, errorText } from "../studio/api";
import { emit } from "../../core/events/bus";
import { isLocal, loadConfig, type MentorConfig } from "../mentor/store";

export const ROLES = ["architect", "coder", "reviewer", "tester", "debugger", "writer"] as const;
export type Role = (typeof ROLES)[number];

const ROLE_PROMPT: Record<Role, string> = {
  architect: "You are a senior software architect. Think about requirements, structure, technology choices and risks. Be concrete.",
  coder: "You are a senior software engineer. Produce complete, working, idiomatic code in fenced code blocks with a file path comment on the first line. Explain briefly.",
  reviewer: "You are a strict code reviewer. Find bugs, security problems, missing error handling and unclear naming. List concrete fixes.",
  tester: "You are a test engineer. Write focused automated tests (unit/integration) in fenced code blocks and explain what they cover.",
  debugger: "You are a debugging expert. Find the root cause from the evidence, explain it, and give the minimal fix.",
  writer: "You are a technical writer. Write clear documentation (README, usage, API) in Markdown.",
};

export type StepStatus = "waiting" | "running" | "done" | "failed" | "skipped";
export interface Step { title: string; role: Role; status: StepStatus; output: string; startedAt?: number; endedAt?: number; error?: string }
export type RunStatus = "planning" | "running" | "done" | "failed" | "cancelled";
export interface Run {
  id: string; goal: string; context: string; lead: Role; team: boolean; review: boolean;
  provider: string; model: string; status: RunStatus; steps: Step[]; createdAt: number; endedAt?: number; error?: string; chars: number; calls: number;
}

// ---------- store ----------
const KEY = "gc.agents.runs";
const subs = new Set<() => void>();
let runs: Run[] = load();
const active = new Map<string, { cancelled: boolean; callId: number | null; abort?: () => void }>();

function load(): Run[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Run[];
    // A run that was in progress when the app closed cannot continue: mark it honestly.
    return Array.isArray(v) ? v.map((r) => (r.status === "planning" || r.status === "running" ? { ...r, status: "cancelled" as const, error: "interrupted" } : r)) : [];
  } catch {
    return [];
  }
}
function commit(next: Run[]) {
  runs = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(runs.slice(0, 30).map((r) => ({ ...r, steps: r.steps.map((s) => ({ ...s, output: s.output.slice(0, 20000) })) }))));
  } catch {
    /* storage full or blocked: keep in memory */
  }
  subs.forEach((f) => f());
}
const patch = (id: string, f: (r: Run) => Run) => commit(runs.map((r) => (r.id === id ? f(r) : r)));
const patchStep = (id: string, i: number, f: (s: Step) => Step) => patch(id, (r) => ({ ...r, steps: r.steps.map((s, j) => (j === i ? f(s) : s)) }));

export function useRuns(): Run[] {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => runs, () => runs);
}
export const deleteRun = (id: string) => commit(runs.filter((r) => r.id !== id));
export const clearRuns = () => commit(runs.filter((r) => active.has(r.id)));

// ---------- pure helpers (tested) ----------
/** Reads the plan from the model's reply: a JSON array, or a numbered / bulleted list. */
export function parsePlan(reply: string): { title: string; role: Role }[] {
  const clean = (x: string) => x.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").replace(/\*\*/g, "").trim();
  const roleOf = (x: unknown, title: string): Role => {
    const r = String(x ?? "").toLowerCase();
    if ((ROLES as readonly string[]).includes(r)) return r as Role;
    if (/test/i.test(title)) return "tester";
    if (/review|audit/i.test(title)) return "reviewer";
    if (/doc|readme/i.test(title)) return "writer";
    if (/design|architect|plan|structure/i.test(title)) return "architect";
    return "coder";
  };
  const json = reply.match(/\[[\s\S]*\]/);
  if (json) {
    try {
      const arr = JSON.parse(json[0]) as unknown[];
      const steps = arr
        .map((x) => (typeof x === "string" ? { title: clean(x), role: roleOf(null, x) } : x && typeof x === "object" ? { title: clean(String((x as { title?: unknown }).title ?? (x as { step?: unknown }).step ?? "")), role: roleOf((x as { role?: unknown }).role, String((x as { title?: unknown }).title ?? "")) } : null))
        .filter((x): x is { title: string; role: Role } => !!x && x.title.length > 2);
      if (steps.length) return steps.slice(0, 8);
    } catch {
      /* not JSON: fall through to the list */
    }
  }
  return reply.split(/\r?\n/).filter((l) => /^\s*(?:\d+[.)]|[-*•])\s+\S/.test(l)).map((l) => ({ title: clean(l).slice(0, 160), role: roleOf(null, l) })).filter((s) => s.title.length > 2).slice(0, 8);
}

/** Code blocks in an answer, with the file path from a first-line comment when present. */
export function codeBlocks(text: string): { lang: string; path: string | null; code: string }[] {
  const out: { lang: string; path: string | null; code: string }[] = [];
  const re = /```([\w+#.-]*)[^\n]*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const code = m[2];
    const first = code.split("\n")[0];
    const p = first.match(/^\s*(?:\/\/|#|--|<!--|\/\*)\s*(?:file:\s*)?([\w./\\-]+\.[A-Za-z0-9]+)\s*(?:-->|\*\/)?\s*$/i);
    out.push({ lang: m[1] || "text", path: p ? p[1].replace(/\\/g, "/") : null, code: p ? code.split("\n").slice(1).join("\n") : code });
  }
  return out;
}

export interface Stats { runs: number; done: number; failed: number; cancelled: number; avgMs: number; chars: number; calls: number; byModel: [string, number][]; byRole: [Role, number][] }
export function stats(list: Run[]): Stats {
  const ended = list.filter((r) => r.endedAt);
  const byModel = new Map<string, number>();
  const byRole = new Map<Role, number>();
  for (const r of list) {
    byModel.set(`${r.provider} · ${r.model}`, (byModel.get(`${r.provider} · ${r.model}`) ?? 0) + 1);
    for (const s of r.steps) if (s.status === "done") byRole.set(s.role, (byRole.get(s.role) ?? 0) + 1);
  }
  return {
    runs: list.length,
    done: list.filter((r) => r.status === "done").length,
    failed: list.filter((r) => r.status === "failed").length,
    cancelled: list.filter((r) => r.status === "cancelled").length,
    avgMs: ended.length ? Math.round(ended.reduce((a, r) => a + (r.endedAt! - r.createdAt), 0) / ended.length) : 0,
    chars: list.reduce((a, r) => a + r.chars, 0),
    calls: list.reduce((a, r) => a + r.calls, 0),
    byModel: [...byModel].sort((a, b) => b[1] - a[1]),
    byRole: [...byRole].sort((a, b) => b[1] - a[1]),
  };
}

// ---------- execution ----------
type ChatEvent = { kind: "text"; text: string } | { kind: "done" } | { kind: "error"; message: string };

async function call(runId: string, cfg: MentorConfig, system: string, user: string, onText: (t: string) => void): Promise<string> {
  const ctl = active.get(runId);
  if (!ctl || ctl.cancelled) throw new Error("cancelled");
  let text = "";
  const finished = new Promise<string>((resolve, reject) => {
    ctl.abort = () => reject(new Error("cancelled"));
    void channel<ChatEvent>((ev) => {
      if (ev.kind === "text") { text += ev.text; onText(text); }
      else if (ev.kind === "done") resolve(text);
      else reject(new Error(ev.message));
    }).then(async (ch) => {
      try {
        ctl.callId = await invoke<number>("ai_chat", {
          req: { provider: cfg.provider, model: cfg.model, baseUrl: cfg.baseUrl || null, temperature: 0.3, messages: [{ role: "system", content: system }, { role: "user", content: user }] },
          onEvent: ch,
        });
      } catch (e) {
        reject(new Error(errorText(e)));
      }
    });
  });
  try {
    const out = await finished;
    patch(runId, (r) => ({ ...r, calls: r.calls + 1, chars: r.chars + out.length }));
    return out;
  } finally {
    ctl.callId = null;
    ctl.abort = undefined;
  }
}

export interface StartOptions { goal: string; context: string; lead: Role; team: boolean; review: boolean; language: string }

export function needsConsent(cfg = loadConfig()): boolean {
  if (isLocal(cfg)) return false;
  try {
    return !(JSON.parse(localStorage.getItem("gc.mentor.consent") ?? "[]") as string[]).includes(cfg.provider);
  } catch {
    return true;
  }
}
export function giveConsent(cfg = loadConfig()) {
  try {
    const list = JSON.parse(localStorage.getItem("gc.mentor.consent") ?? "[]") as string[];
    localStorage.setItem("gc.mentor.consent", JSON.stringify([...new Set([...list, cfg.provider])]));
  } catch {
    /* storage blocked */
  }
}

export async function startRun(o: StartOptions): Promise<string> {
  if (!isTauri()) throw new Error("desktop only");
  const cfg = loadConfig();
  const id = `r${Date.now().toString(36)}`;
  const run: Run = { id, goal: o.goal, context: o.context.slice(0, 40000), lead: o.lead, team: o.team, review: o.review, provider: cfg.provider, model: cfg.model, status: "planning", steps: [], createdAt: Date.now(), chars: 0, calls: 0 };
  commit([run, ...runs]);
  active.set(id, { cancelled: false, callId: null });
  emit("ai.start", `Agent: ${o.goal.slice(0, 60)}`);
  const lang = `Answer in the user's interface language (${o.language}) for prose; keep code and identifiers in English.`;
  const ctx = o.context.trim() ? `\n\nProject context:\n${o.context.slice(0, 40000)}` : "";
  try {
    // 1. Plan
    let plan: { title: string; role: Role }[];
    if (o.team) {
      const reply = await call(id, cfg, `${ROLE_PROMPT.architect} ${lang}`,
        `Goal: ${o.goal}${ctx}\n\nBreak this goal into 3 to 7 concrete steps. Reply ONLY with a JSON array like [{"title":"...","role":"architect|coder|reviewer|tester|debugger|writer"}].`, () => {});
      plan = parsePlan(reply);
      if (!plan.length) plan = [{ title: o.goal, role: o.lead }];
    } else plan = [{ title: o.goal, role: o.lead }];
    if (o.review) plan.push({ title: "Review the result and list concrete fixes", role: "reviewer" });
    patch(id, (r) => ({ ...r, status: "running", steps: plan.map((p) => ({ ...p, status: "waiting", output: "" })) }));

    // 2. Execute each step with its role; later steps see earlier results.
    for (let i = 0; i < plan.length; i++) {
      if (active.get(id)?.cancelled) throw new Error("cancelled");
      patchStep(id, i, (s) => ({ ...s, status: "running", startedAt: Date.now() }));
      const before = runs.find((r) => r.id === id)!.steps.slice(0, i).map((s, j) => `### Step ${j + 1}: ${s.title} (${s.role})\n${s.output.slice(0, 6000)}`).join("\n\n");
      try {
        const out = await call(id, cfg, `${ROLE_PROMPT[plan[i].role]} ${lang}`,
          `Overall goal: ${o.goal}${ctx}\n\nPlan:\n${plan.map((p, j) => `${j + 1}. ${p.title}`).join("\n")}\n\n${before ? `Results so far:\n${before}\n\n` : ""}Now do step ${i + 1}: ${plan[i].title}`,
          (text) => patchStep(id, i, (s) => ({ ...s, output: text })));
        patchStep(id, i, (s) => ({ ...s, status: "done", output: out, endedAt: Date.now() }));
      } catch (e) {
        const msg = errorText(e);
        patchStep(id, i, (s) => ({ ...s, status: msg === "cancelled" ? "skipped" : "failed", error: msg, endedAt: Date.now() }));
        throw e;
      }
    }
    patch(id, (r) => ({ ...r, status: "done", endedAt: Date.now() }));
    emit("ai.done", `Agent: ${o.goal.slice(0, 60)}`);
  } catch (e) {
    const msg = errorText(e);
    const cancelled = msg === "cancelled" || active.get(id)?.cancelled;
    patch(id, (r) => ({ ...r, status: cancelled ? "cancelled" : "failed", error: cancelled ? undefined : msg, endedAt: Date.now(), steps: r.steps.map((s) => (s.status === "waiting" ? { ...s, status: "skipped" } : s)) }));
    if (!cancelled) emit("ai.error", msg.slice(0, 80));
  } finally {
    active.delete(id);
  }
  return id;
}

export function cancelRun(id: string) {
  const c = active.get(id);
  if (!c) return;
  c.cancelled = true;
  if (c.callId != null) void invoke("ai_chat_cancel", { id: c.callId }).catch(() => {});
  c.abort?.(); // do not wait for the next streamed piece
}
export const isActive = (id: string) => active.has(id);
