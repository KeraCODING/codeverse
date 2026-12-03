import { describe, expect, it } from "vitest";
import { analyze, findCalls, findEndpoints, normalizePath } from "./radar";

describe("contract radar", () => {
  it("normalises paths from every framework style", () => {
    expect(["/users/:id/", "/users/{id}", "/users/<int:id>", "/users/${id}?x=1", "http://localhost:3000/users/:userId"].map(normalizePath)).toEqual(Array(5).fill("/users/:p"));
  });
  it("finds Express, FastAPI, NestJS, Spring, Axum routes", () => {
    expect(findEndpoints("s.js", 'app.get("/users", h);\nrouter.post(\'/users/:id\', h)').map((e) => `${e.method} ${e.norm}`)).toEqual(["GET /users", "POST /users/:p"]);
    expect(findEndpoints("main.py", '@app.get("/items/{id}")\ndef x(): pass').map((e) => `${e.method} ${e.norm}`)).toEqual(["GET /items/:p"]);
    expect(findEndpoints("c.ts", "@Controller('cats')\nclass C {\n  @Get(':id')\n  one() {}\n  @Post()\n  add() {}\n}").map((e) => `${e.method} ${e.norm}`)).toEqual(["GET /cats/:p", "POST /cats"]);
    expect(findEndpoints("C.java", '@RequestMapping("/api")\nclass C { @GetMapping("/orders") List x() {} }').map((e) => `${e.method} ${e.norm}`)).toEqual(["GET /api/orders"]);
    expect(findEndpoints("main.rs", 'Router::new().route("/health", get(h))').map((e) => `${e.method} ${e.norm}`)).toEqual(["GET /health"]);
  });
  it("finds client calls with their method", () => {
    const c = findCalls("a.ts", 'fetch(`/api/users/${id}`)\nfetch("/api/users", { method: "POST" })\naxios.delete("/api/users/1")\nfetch("/logo.png")');
    expect(c.map((x) => `${x.method} ${x.norm}`)).toEqual(["GET /api/users/:p", "POST /api/users", "DELETE /api/users/1"]);
  });
  it("reports broken calls, wrong methods and unused routes", () => {
    const r = analyze([
      { path: "server.js", text: 'app.get("/api/users", h)\napp.get("/api/users/:id", h)\napp.get("/api/admin", h)' },
      { path: "ui.js", text: 'fetch("/api/users")\nfetch("/api/users/7", { method: "DELETE" })\nfetch("/api/orders")' },
    ]);
    expect(r.broken.map((c) => c.norm)).toEqual(["/api/orders"]);
    expect(r.wrongMethod.map((w) => [w.call.method, w.allowed])).toEqual([["DELETE", ["GET"]]]);
    expect(r.unused.map((e) => e.norm).sort()).toEqual(["/api/admin", "/api/users/:p"]);
  });
});
