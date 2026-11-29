import { PROJECTS, RETRO, type Challenge, type Project, type Role, type Task } from "./content";

export type Column = "backlog" | "todo" | "doing" | "review" | "testing" | "done";
export const COLUMNS: Column[] = ["todo", "doing", "review", "testing", "done"];
export const SPRINT_DAYS = 10;
export const SPRINTS = 2;
export const WIP_LIMIT = 3;

export interface Card {
  id: string;
  col: Column;
  /** Work done in points (0..task.points). */
  done: number;
  /** 0..100, decided by challenge answers or teammates. */
  quality: number;
  solved?: boolean;
  bounced?: number;
}

export interface LogEntry {
  sprint: number;
  day: number;
  text: string;
  tone?: "ok" | "bad" | "info";
}

export interface Game {
  project: string;
  role: Role;
  sprint: number;
  day: number;
  phase: "planning" | "running" | "retro" | "finished";
  cards: Card[];
  capacity: number;
  dayPenalty: number;
  penaltyDays: number;
  qualityBonus: number;
  committed: number[];
  delivered: number[];
  correct: number;
  answered: number;
  bugsEscaped: number;
  firedEvents: string[];
  log: LogEntry[];
}

/** Deterministic pseudo-random in [0, 1) from a string. */
export function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10000) / 10000;
}

export const projectOf = (g: Pick<Game, "project">): Project => PROJECTS.find((p) => p.id === g.project)!;
export const taskOf = (g: Pick<Game, "project">, id: string): Task => projectOf(g).tasks.find((t) => t.id === id)!;

export function newGame(project: string, role: Role): Game {
  const p = PROJECTS.find((x) => x.id === project)!;
  return {
    project, role, sprint: 1, day: 1, phase: "planning",
    cards: p.tasks.filter((t) => !t.unplanned).map((t) => ({ id: t.id, col: "backlog", done: 0, quality: 0 })),
    capacity: 12, dayPenalty: 0, penaltyDays: 0, qualityBonus: 0,
    committed: [], delivered: [], correct: 0, answered: 0, bugsEscaped: 0, firedEvents: [], log: [],
  };
}

/** Tasks that may be planned: dependencies must be done or already planned. */
export function canPlan(g: Game, id: string, planned: Set<string>) {
  const deps = taskOf(g, id).dependsOn ?? [];
  return deps.every((d) => planned.has(d) || g.cards.find((c) => c.id === d)?.col === "done");
}

export function plannedPoints(g: Game, ids: string[]) {
  return ids.reduce((s, id) => s + taskOf(g, id).points, 0);
}

export function startSprint(g: Game, ids: string[]): Game {
  const set = new Set(ids);
  const pts = plannedPoints(g, ids);
  return {
    ...g,
    phase: "running",
    day: 1,
    committed: [...g.committed, pts],
    cards: g.cards.map((c) => (set.has(c.id) && c.col === "backlog" ? { ...c, col: "todo" } : c)),
    log: [...g.log, { sprint: g.sprint, day: 1, text: `plan:${ids.length}:${pts}`, tone: "info" }],
  };
}

export const isMine = (g: Game, id: string) => taskOf(g, id).role === g.role;

export function move(g: Game, id: string, col: Column): Game {
  return { ...g, cards: g.cards.map((c) => (c.id === id ? { ...c, col } : c)) };
}

export function startTask(g: Game, id: string): { game: Game; error?: "wip" | "deps" } {
  const doing = g.cards.filter((c) => c.col === "doing").length;
  if (doing >= WIP_LIMIT) return { game: g, error: "wip" };
  const deps = taskOf(g, id).dependsOn ?? [];
  if (!deps.every((d) => { const c = g.cards.find((x) => x.id === d); return c && ["review", "testing", "done"].includes(c.col); })) return { game: g, error: "deps" };
  return { game: move(g, id, "doing") };
}

/** Grade an answer: returns 0..1. */
export function grade(c: Challenge, answer: number | number[]): number {
  if (c.kind === "choice") return answer === c.answer ? 1 : 0;
  if (c.kind === "multi") {
    const a = new Set(answer as number[]);
    const right = c.answers.filter((x) => a.has(x)).length;
    const wrong = [...a].filter((x) => !c.answers.includes(x)).length;
    return Math.max(0, (right - wrong) / c.answers.length);
  }
  const order = answer as number[];
  let ok = 0;
  order.forEach((v, i) => (ok += v === i ? 1 : 0));
  return ok / c.steps.length;
}

/** The player solves their own task: work is completed, quality comes from the answer. */
export function solve(g: Game, id: string, score: number): Game {
  const t = taskOf(g, id);
  const quality = Math.round(40 + score * 60 + g.qualityBonus);
  return {
    ...g,
    correct: g.correct + score,
    answered: g.answered + 1,
    cards: g.cards.map((c) => (c.id === id ? { ...c, done: t.points, quality: Math.min(100, quality), solved: true, col: "review" } : c)),
    log: [...g.log, { sprint: g.sprint, day: g.day, text: `solved:${id}:${Math.round(score * 100)}`, tone: score >= 0.99 ? "ok" : score > 0.5 ? "info" : "bad" }],
  };
}

export const dailyCapacity = (g: Game) => Math.max(1, Math.round(g.capacity / 4) - (g.penaltyDays > 0 ? g.dayPenalty : 0));

/** Advance one day: teammates work, reviews and testing move cards, events fire. */
export function nextDay(g: Game): Game {
  let x: Game = { ...g, cards: g.cards.map((c) => ({ ...c })), log: [...g.log] };
  const L = (text: string, tone?: LogEntry["tone"]) => x.log.push({ sprint: x.sprint, day: x.day, text, tone });
  // testing → done or back to doing
  for (const c of x.cards.filter((c) => c.col === "testing")) {
    const r = hash01(`${x.project}${c.id}${x.sprint}${x.day}${c.bounced ?? 0}`) * 100;
    if (c.quality < 55 && r > c.quality && (c.bounced ?? 0) < 1) {
      c.col = "doing";
      c.bounced = (c.bounced ?? 0) + 1;
      c.done = Math.floor(taskOf(x, c.id).points / 2);
      c.solved = false;
      c.quality = Math.max(c.quality, 60);
      L(`bounced:${c.id}`, "bad");
    } else {
      c.col = "done";
      if (c.quality < 60) x.bugsEscaped++;
      L(`done:${c.id}`, "ok");
    }
  }
  for (const c of x.cards.filter((c) => c.col === "review")) {
    c.col = "testing";
    L(`reviewed:${c.id}`);
  }
  // teammates work on cards in progress that are not the player's
  let budget = dailyCapacity(x);
  for (const c of x.cards.filter((c) => c.col === "doing" && !isMine(x, c.id))) {
    const t = taskOf(x, c.id);
    const work = Math.min(budget, t.points - c.done);
    c.done += work;
    budget -= work;
    if (c.done >= t.points) {
      c.col = "review";
      c.quality = Math.round(65 + hash01(`${c.id}q${x.sprint}`) * 30 + x.qualityBonus);
      L(`teamDone:${c.id}`);
    }
    if (budget <= 0) break;
  }
  // teammates pull new work from To do (not the player's tasks)
  for (const c of x.cards.filter((c) => c.col === "todo" && !isMine(x, c.id))) {
    if (x.cards.filter((y) => y.col === "doing").length >= WIP_LIMIT) break;
    const r = startTask(x, c.id);
    if (!r.error) {
      x = { ...r.game, log: x.log };
      L(`teamStart:${c.id}`);
    }
  }
  if (x.penaltyDays > 0) x.penaltyDays--;
  x.day++;
  // events
  for (const ev of projectOf(x).events) {
    const key = `${ev.sprint}-${ev.day}`;
    if (ev.sprint === x.sprint && ev.day === x.day && !x.firedEvents.includes(key)) {
      x.firedEvents = [...x.firedEvents, key];
      L(`event:${key}`, "bad");
      if (ev.effect.addTask && !x.cards.some((c) => c.id === ev.effect.addTask)) x.cards.push({ id: ev.effect.addTask, col: "todo", done: 0, quality: 0 });
      if (ev.effect.capacity) (x.dayPenalty = -ev.effect.capacity), (x.penaltyDays = 2);
      if (ev.effect.scope) {
        const c = x.cards.find((y) => y.id === ev.effect.scope);
        if (c && c.col === "backlog") c.col = "todo";
      }
    }
  }
  if (x.day > SPRINT_DAYS) return endSprint(x);
  return x;
}

export function sprintDelivered(g: Game) {
  return g.cards.filter((c) => c.col === "done").reduce((s, c) => s + taskOf(g, c.id).points, 0) - g.delivered.reduce((a, b) => a + b, 0);
}

export function endSprint(g: Game): Game {
  const delivered = sprintDelivered(g);
  // unfinished work returns to the backlog with its progress
  const cards = g.cards.map((c) => (c.col === "done" || c.col === "backlog" ? c : { ...c, col: c.col === "todo" ? ("backlog" as Column) : c.col }));
  const allDone = cards.every((c) => c.col === "done");
  return { ...g, cards, delivered: [...g.delivered, delivered], day: SPRINT_DAYS, phase: g.sprint >= SPRINTS || allDone ? "finished" : "retro" };
}

export function applyRetro(g: Game, id: string): Game {
  const r = RETRO.find((x) => x.id === id)!;
  return {
    ...g,
    phase: "planning",
    sprint: g.sprint + 1,
    day: 1,
    capacity: g.capacity + (r.effect.capacity ?? 0),
    qualityBonus: g.qualityBonus + (r.effect.quality ?? 0),
    log: [...g.log, { sprint: g.sprint, day: SPRINT_DAYS, text: `retro:${id}`, tone: "info" }],
  };
}

export interface Evaluation {
  delivery: number;
  quality: number;
  skill: number;
  predictability: number;
  total: number;
  grade: "A" | "B" | "C" | "D";
}

export function evaluate(g: Game): Evaluation {
  const p = projectOf(g);
  const total = p.tasks.filter((t) => g.cards.some((c) => c.id === t.id)).reduce((s, t) => s + t.points, 0);
  const doneCards = g.cards.filter((c) => c.col === "done");
  const donePts = doneCards.reduce((s, c) => s + taskOf(g, c.id).points, 0);
  const delivery = total ? Math.round((donePts / total) * 100) : 0;
  const quality = doneCards.length ? Math.max(0, Math.round(doneCards.reduce((s, c) => s + Math.min(100, c.quality), 0) / doneCards.length - g.bugsEscaped * 10)) : 0;
  const skill = g.answered ? Math.round((g.correct / g.answered) * 100) : 0;
  const committed = g.committed.reduce((a, b) => a + b, 0);
  const predictability = committed ? Math.max(0, Math.round(100 - (Math.abs(committed - g.delivered.reduce((a, b) => a + b, 0)) / committed) * 100)) : 0;
  const sum = Math.round(delivery * 0.3 + quality * 0.25 + skill * 0.3 + predictability * 0.15);
  return { delivery, quality, skill, predictability, total: sum, grade: sum >= 85 ? "A" : sum >= 70 ? "B" : sum >= 50 ? "C" : "D" };
}
