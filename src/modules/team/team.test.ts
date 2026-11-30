import { describe, expect, it } from "vitest";
import { can, exportTeam, importTeam, mergeTeams, newTeam, removeMember, setRole } from "./model";

describe("team workspace", () => {
  it("enforces the permission matrix", () => {
    expect(can("viewer", "comment")).toBe(false);
    expect(can("member", "editTasks")).toBe(true);
    expect(can("member", "delete")).toBe(false);
    expect(can("admin", "invite")).toBe(true);
    expect(can("admin", "changeRoles")).toBe(false);
    expect(can("owner", "deleteTeam")).toBe(true);
    expect(can(undefined, "read")).toBe(false);
  });
  it("always keeps an owner", () => {
    const t = newTeam("A", "Ana");
    expect(setRole(t, t.members[0].id, "member")).toBeNull();
    expect(removeMember(t, t.members[0].id)).toBeNull();
  });
  it("round-trips export/import and rejects bad files", () => {
    const t = newTeam("A", "Ana");
    expect(importTeam(exportTeam(t)).team?.name).toBe("A");
    expect(importTeam("{").error).toBe("json");
    expect(importTeam(JSON.stringify({ format: "x" })).error).toBe("format");
    expect(importTeam(JSON.stringify({ format: "codeverse-team@1", team: { name: "x" } })).error).toBe("shape");
  });
  it("merges two copies: union of tasks/comments, newest doc wins", () => {
    const a = newTeam("A", "Ana");
    const b = structuredClone(a);
    a.tasks.push({ id: "k1", projectId: a.projects[0].id, title: "one", status: "todo", comments: [{ id: "c1", author: "x", text: "hi", at: 1 }] });
    b.tasks.push({ id: "k1", projectId: a.projects[0].id, title: "one", status: "done", comments: [{ id: "c2", author: "y", text: "yo", at: 2 }] });
    a.docs.push({ id: "d", title: "old", kind: "doc", body: "1", updatedBy: "x", updatedAt: 1 });
    b.docs.push({ id: "d", title: "new", kind: "doc", body: "2", updatedBy: "y", updatedAt: 5 });
    const m = mergeTeams(a, b);
    expect(m.tasks[0].comments.map((c) => c.id)).toEqual(["c1", "c2"]);
    expect(m.docs[0].title).toBe("new");
  });
});
