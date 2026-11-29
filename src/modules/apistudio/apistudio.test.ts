import { describe, expect, it } from "vitest";
import { MockApi, parseGraphQL } from "./mock";
import { prettyBody, substitute, send } from "./http";
import { apiDoc } from "./ApiStudioPage";

const req = (method: string, url: string, body?: unknown, headers: Record<string, string> = {}) => ({ method, url, headers, body: body === undefined ? undefined : JSON.stringify(body) });

describe("API studio", () => {
  it("serves a REST resource with proper status codes", () => {
    const api = new MockApi();
    expect(api.handle(req("GET", "mock://api/users")).status).toBe(200);
    expect((api.handle(req("GET", "mock://api/users?city=baku")).body as unknown[]).length).toBe(2);
    const created = api.handle(req("POST", "mock://api/users", { name: "Nigar", email: "n@mail.az" }));
    expect(created.status).toBe(201);
    expect(created.headers?.location).toBe("/users/4");
    expect(api.handle(req("POST", "mock://api/users", { name: "X", email: "n@mail.az" })).status).toBe(409);
    expect(api.handle(req("POST", "mock://api/users", { name: "X" })).status).toBe(422);
    expect(api.handle(req("PUT", "mock://api/users/2", { name: "M" })).status).toBe(422);
    expect(api.handle(req("PATCH", "mock://api/users/2", { city: "Baku" })).body).toMatchObject({ id: 2, city: "Baku" });
    expect(api.handle(req("DELETE", "mock://api/users/3")).status).toBe(204);
    expect(api.handle(req("GET", "mock://api/users/3")).status).toBe(404);
    expect(api.handle(req("DELETE", "mock://api/users")).status).toBe(405);
    expect(api.handle({ method: "POST", url: "mock://api/users", headers: {}, body: "{bad" }).status).toBe(400);
  });

  it("requires a bearer token from /login for /me", () => {
    const api = new MockApi();
    expect(api.handle(req("GET", "mock://api/me")).status).toBe(401);
    const login = api.handle(req("POST", "mock://api/login", { username: "admin", password: "secret" }));
    const token = (login.body as { token: string }).token;
    expect(api.handle(req("GET", "mock://api/me", undefined, { Authorization: `Bearer ${token}` })).status).toBe(200);
  });

  it("answers a GraphQL subset", () => {
    const api = new MockApi();
    const r = api.graphql("query ($id: Int) { user(id: $id) { name todos { title } } }", { id: 1 }) as { data: { user: { name: string; todos: unknown[] } } };
    expect(r.data.user.name).toBe("Aysel");
    expect(r.data.user.todos).toHaveLength(2);
    const m = api.graphql('mutation { addUser(name: "Kamal", email: "k@mail.az") { id name } }', {}) as { data: { addUser: { id: number } } };
    expect(m.data.addUser.id).toBe(4);
    expect((api.graphql("{ users { nope } }", {}) as { errors: { message: string }[] }).errors[0].message).toContain("nope");
    expect(parseGraphQL("{ a: users { id } }").fields[0]).toMatchObject({ name: "users", alias: "a" });
  });

  it("substitutes variables, pretty-prints and documents", async () => {
    expect(substitute("{{base}}/users/{{ id }}?x={{missing}}", { base: "mock://api", id: "7" })).toBe("mock://api/users/7?x={{missing}}");
    expect(prettyBody('{"a":[1,2]}')).toBe('{\n  "a": [\n    1,\n    2\n  ]\n}');
    expect(prettyBody("<a><b>1</b></a>")).toContain("\n");
    const res = await send({ method: "GET", url: "mock://api/xml", headers: {} });
    expect(res.headers["content-type"]).toContain("xml");
    expect((await send({ method: "GET", url: "ftp://x", headers: {} })).error).toBeTruthy();
    expect(apiDoc({ id: "c", name: "Demo", requests: [{ id: "1", name: "List", method: "GET", url: "/users", params: [], headers: [], auth: { type: "none", token: "", user: "", pass: "", keyName: "", keyValue: "", keyIn: "header" }, bodyType: "none", body: "", gqlQuery: "", gqlVars: "", doc: "All users." }] })).toContain("## List");
  });
});
