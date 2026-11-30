export type TeamRole = "owner" | "admin" | "member" | "viewer";
export type Action = "read" | "comment" | "editTasks" | "editDocs" | "post" | "manageProjects" | "delete" | "invite" | "changeRoles" | "deleteTeam";
export const ROLES: TeamRole[] = ["owner", "admin", "member", "viewer"];

const MATRIX: Record<TeamRole, Action[]> = {
  viewer: ["read"],
  member: ["read", "comment", "editTasks", "editDocs", "post"],
  admin: ["read", "comment", "editTasks", "editDocs", "post", "manageProjects", "delete", "invite"],
  owner: ["read", "comment", "editTasks", "editDocs", "post", "manageProjects", "delete", "invite", "changeRoles", "deleteTeam"],
};
export const ACTIONS = MATRIX.owner;
export const can = (role: TeamRole | undefined, a: Action) => !!role && MATRIX[role].includes(a);

export interface Member { id: string; name: string; role: TeamRole; color: string }
export interface Comment { id: string; author: string; text: string; at: number }
export type TaskStatus = "todo" | "doing" | "done";
export interface TeamTask { id: string; projectId: string; title: string; status: TaskStatus; assignee?: string; due?: string; comments: Comment[] }
export interface Thread { id: string; title: string; author: string; at: number; posts: Comment[] }
export interface DocItem { id: string; title: string; kind: "doc" | "code"; lang?: string; body: string; updatedBy: string; updatedAt: number }
export interface TeamProject { id: string; name: string; desc: string }
export interface Activity { at: number; who: string; text: string }
export interface Team {
  id: string;
  name: string;
  members: Member[];
  projects: TeamProject[];
  tasks: TeamTask[];
  threads: Thread[];
  docs: DocItem[];
  activity: Activity[];
  createdAt: number;
}
export interface TeamState { teams: Team[]; current: string; me: Record<string, string> }

export const COLORS = ["#5b8def", "#e36d8f", "#3fb68b", "#e0a43a", "#9b7be0", "#43b5c9"];
export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function newTeam(name: string, owner: string): Team {
  const me: Member = { id: uid("m"), name: owner, role: "owner", color: COLORS[0] };
  const pid = uid("p");
  return {
    id: uid("t"),
    name,
    members: [me],
    projects: [{ id: pid, name: "General", desc: "" }],
    tasks: [],
    threads: [],
    docs: [],
    activity: [{ at: Date.now(), who: me.id, text: `createdTeam|${name}` }],
    createdAt: Date.now(),
  };
}

export function log(team: Team, who: string, text: string): Team {
  return { ...team, activity: [{ at: Date.now(), who, text }, ...team.activity].slice(0, 200) };
}

/** A role change must leave at least one owner. */
export function setRole(team: Team, memberId: string, role: TeamRole): Team | null {
  const members = team.members.map((m) => (m.id === memberId ? { ...m, role } : m));
  if (!members.some((m) => m.role === "owner")) return null;
  return { ...team, members };
}

export function removeMember(team: Team, memberId: string): Team | null {
  const members = team.members.filter((m) => m.id !== memberId);
  if (!members.some((m) => m.role === "owner")) return null;
  return { ...team, members, tasks: team.tasks.map((t) => (t.assignee === memberId ? { ...t, assignee: undefined } : t)) };
}

export const EXPORT_FORMAT = "codeverse-team@1";

export function exportTeam(team: Team) {
  return JSON.stringify({ format: EXPORT_FORMAT, exportedAt: new Date().toISOString(), team }, null, 2);
}

/** Validates an exported bundle. Returns the team or an error key. */
export function importTeam(text: string): { team?: Team; error?: "json" | "format" | "shape" } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { error: "json" };
  }
  const d = data as { format?: string; team?: Team };
  if (d?.format !== EXPORT_FORMAT) return { error: "format" };
  const t = d.team;
  const arr = (x: unknown) => Array.isArray(x);
  if (!t || typeof t.name !== "string" || ![t.members, t.projects, t.tasks, t.threads, t.docs, t.activity].every(arr)) return { error: "shape" };
  if (!t.members.every((m) => typeof m.id === "string" && typeof m.name === "string" && ROLES.includes(m.role))) return { error: "shape" };
  if (!t.members.some((m) => m.role === "owner")) return { error: "shape" };
  return { team: t };
}

/** Merge an imported copy into an existing one: newer docs win, everything else is a union by id. */
export function mergeTeams(local: Team, incoming: Team): Team {
  const union = <T extends { id: string }>(a: T[], b: T[], pick: (x: T, y: T) => T = (x) => x) => {
    const map = new Map(a.map((x) => [x.id, x]));
    for (const y of b) map.set(y.id, map.has(y.id) ? pick(map.get(y.id)!, y) : y);
    return [...map.values()];
  };
  const mergeComments = (x: { comments: Comment[] }, y: { comments: Comment[] }) => union(x.comments, y.comments).sort((p, q) => p.at - q.at);
  return {
    ...local,
    members: union(local.members, incoming.members),
    projects: union(local.projects, incoming.projects),
    tasks: union(local.tasks, incoming.tasks, (x, y) => ({ ...y, comments: mergeComments(x, y) })),
    threads: union(local.threads, incoming.threads, (x, y) => ({ ...x, posts: union(x.posts, y.posts).sort((p, q) => p.at - q.at) })),
    docs: union(local.docs, incoming.docs, (x, y) => (y.updatedAt > x.updatedAt ? y : x)),
    activity: [...local.activity, ...incoming.activity.filter((a) => !local.activity.some((b) => b.at === a.at && b.text === a.text))].sort((a, b) => b.at - a.at).slice(0, 200),
  };
}
