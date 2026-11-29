// An offline practice API: REST resources, auth, XML, slow and failing endpoints, and a small
// GraphQL subset. Requests to mock://api/... never leave the device.

export interface ApiRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}
export interface ApiResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  ms: number;
  ttfb?: number;
  size: number;
  error?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  city: string;
}
interface Todo {
  id: number;
  userId: number;
  title: string;
  done: boolean;
}

export class MockApi {
  users: User[] = [
    { id: 1, name: "Aysel", email: "aysel@mail.az", city: "Baku" },
    { id: 2, name: "Murad", email: "murad@mail.az", city: "Ganja" },
    { id: 3, name: "Leyla", email: "leyla@mail.az", city: "Baku" },
  ];
  todos: Todo[] = [
    { id: 1, userId: 1, title: "Learn fetch", done: true },
    { id: 2, userId: 1, title: "Build an API", done: false },
    { id: 3, userId: 2, title: "Write tests", done: false },
  ];
  private nextUser = 4;
  private nextTodo = 4;
  static TOKEN = "demo-token-123";

  handle(req: ApiRequest): { status: number; body: unknown; headers?: Record<string, string>; delay?: number; raw?: string; contentType?: string } {
    const u = new URL(req.url.replace(/^mock:\/\/api/, "http://mock.local"));
    const path = u.pathname.replace(/\/+$/, "") || "/";
    const m = req.method.toUpperCase();
    const json = () => {
      if (!req.body) return {};
      try {
        return JSON.parse(req.body);
      } catch {
        throw new HttpError(400, { error: "Body is not valid JSON" });
      }
    };
    try {
      if (path === "/" && m === "GET") return { status: 200, body: { name: "GhostCoder practice API", endpoints: ["GET /users", "GET /users/:id", "POST /users", "PUT/PATCH/DELETE /users/:id", "GET /todos?userId=1", "POST /login", "GET /me (Bearer token)", "GET /slow", "GET /error", "GET /xml", "POST /graphql"] } };
      if (path === "/users") {
        if (m === "GET") {
          const city = u.searchParams.get("city");
          return { status: 200, body: city ? this.users.filter((x) => x.city.toLowerCase() === city.toLowerCase()) : this.users, headers: { "x-total-count": String(this.users.length) } };
        }
        if (m === "POST") {
          const b = json();
          if (!b.name || !b.email) throw new HttpError(422, { error: "name and email are required" });
          if (this.users.some((x) => x.email === b.email)) throw new HttpError(409, { error: "email already exists" });
          const nu = { id: this.nextUser++, name: String(b.name), email: String(b.email), city: String(b.city ?? "") };
          this.users.push(nu);
          return { status: 201, body: nu, headers: { location: `/users/${nu.id}` } };
        }
        throw new HttpError(405, { error: `Method ${m} not allowed` }, { allow: "GET, POST" });
      }
      const um = /^\/users\/(\d+)$/.exec(path);
      if (um) {
        const id = Number(um[1]);
        const i = this.users.findIndex((x) => x.id === id);
        if (i < 0) throw new HttpError(404, { error: `user ${id} not found` });
        if (m === "GET") return { status: 200, body: this.users[i] };
        if (m === "PUT") {
          const b = json();
          if (!b.name || !b.email) throw new HttpError(422, { error: "PUT replaces the whole resource: name and email are required" });
          this.users[i] = { id, name: b.name, email: b.email, city: b.city ?? "" };
          return { status: 200, body: this.users[i] };
        }
        if (m === "PATCH") {
          this.users[i] = { ...this.users[i], ...json(), id };
          return { status: 200, body: this.users[i] };
        }
        if (m === "DELETE") {
          this.users.splice(i, 1);
          return { status: 204, body: null };
        }
        throw new HttpError(405, { error: `Method ${m} not allowed` }, { allow: "GET, PUT, PATCH, DELETE" });
      }
      if (path === "/todos") {
        if (m === "GET") {
          const uid = u.searchParams.get("userId");
          return { status: 200, body: uid ? this.todos.filter((x) => x.userId === Number(uid)) : this.todos };
        }
        if (m === "POST") {
          const b = json();
          if (!b.title) throw new HttpError(422, { error: "title is required" });
          const t = { id: this.nextTodo++, userId: Number(b.userId ?? 1), title: String(b.title), done: !!b.done };
          this.todos.push(t);
          return { status: 201, body: t };
        }
      }
      if (path === "/login" && m === "POST") {
        const b = json();
        if (b.username === "admin" && b.password === "secret") return { status: 200, body: { token: MockApi.TOKEN, expiresIn: 3600 } };
        throw new HttpError(401, { error: "wrong username or password (try admin / secret)" });
      }
      if (path === "/me") {
        const auth = Object.entries(req.headers).find(([k]) => k.toLowerCase() === "authorization")?.[1] ?? "";
        if (auth !== `Bearer ${MockApi.TOKEN}`) throw new HttpError(401, { error: "missing or invalid Bearer token — POST /login first" }, { "www-authenticate": "Bearer" });
        return { status: 200, body: { user: "admin", role: "teacher" } };
      }
      if (path === "/slow") return { status: 200, body: { waited: "1200 ms" }, delay: 1200 };
      if (path === "/error") throw new HttpError(500, { error: "Internal Server Error (on purpose)" });
      if (path === "/xml") return { status: 200, raw: `<?xml version="1.0"?><users>${this.users.map((x) => `<user id="${x.id}"><name>${x.name}</name><city>${x.city}</city></user>`).join("")}</users>`, contentType: "application/xml", body: null };
      if (path === "/graphql" && m === "POST") {
        const b = json();
        return { status: 200, body: this.graphql(String(b.query ?? ""), (b.variables ?? {}) as Record<string, unknown>) };
      }
      throw new HttpError(404, { error: `no route for ${m} ${path}` });
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, body: e.body, headers: e.headers };
      throw e;
    }
  }

  /** A tiny GraphQL subset: queries users / user(id) / todos(userId), mutation addUser(name, email). */
  graphql(query: string, vars: Record<string, unknown>) {
    try {
      const doc = parseGraphQL(query, vars);
      const data: Record<string, unknown> = {};
      for (const f of doc.fields) {
        const pick = (obj: Record<string, unknown>, sel: GqlField[]): Record<string, unknown> => {
          const out: Record<string, unknown> = {};
          for (const s of sel) {
            if (s.name === "todos" && "id" in obj) out[s.alias ?? s.name] = this.todos.filter((x) => x.userId === obj.id).map((t) => pick(t as unknown as Record<string, unknown>, s.fields));
            else if (!(s.name in obj)) throw new Error(`Cannot query field "${s.name}"`);
            else out[s.alias ?? s.name] = obj[s.name];
          }
          return out;
        };
        const key = f.alias ?? f.name;
        if (doc.op === "query" && f.name === "users") data[key] = this.users.map((x) => pick(x as unknown as Record<string, unknown>, f.fields));
        else if (doc.op === "query" && f.name === "user") {
          const x = this.users.find((y) => y.id === Number(f.args.id));
          data[key] = x ? pick(x as unknown as Record<string, unknown>, f.fields) : null;
        } else if (doc.op === "query" && f.name === "todos") data[key] = this.todos.filter((x) => f.args.userId === undefined || x.userId === Number(f.args.userId)).map((x) => pick(x as unknown as Record<string, unknown>, f.fields));
        else if (doc.op === "mutation" && f.name === "addUser") {
          const nu = { id: this.nextUser++, name: String(f.args.name ?? ""), email: String(f.args.email ?? ""), city: String(f.args.city ?? "") };
          this.users.push(nu);
          data[key] = pick(nu as unknown as Record<string, unknown>, f.fields);
        } else throw new Error(`Cannot query field "${f.name}" on type "${doc.op === "query" ? "Query" : "Mutation"}"`);
      }
      return { data };
    } catch (e) {
      return { errors: [{ message: (e as Error).message }] };
    }
  }
}

class HttpError extends Error {
  constructor(
    public status: number,
    public body: unknown,
    public headers?: Record<string, string>,
  ) {
    super(String(status));
  }
}

export interface GqlField {
  name: string;
  alias?: string;
  args: Record<string, unknown>;
  fields: GqlField[];
}

/** Parses `query Name($id: Int) { user(id: $id) { name todos { title } } }` (no fragments). */
export function parseGraphQL(src: string, vars: Record<string, unknown> = {}): { op: "query" | "mutation"; fields: GqlField[] } {
  const toks = src.match(/\$?[A-Za-z_][\w]*|-?\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*"|[{}():,!\[\]=]/g) ?? [];
  let i = 0;
  const peek = () => toks[i];
  const next = () => toks[i++];
  const expect = (t: string) => {
    if (next() !== t) throw new Error(`Syntax Error: expected "${t}"`);
  };
  let op: "query" | "mutation" = "query";
  if (peek() === "query" || peek() === "mutation") {
    op = next() as "query" | "mutation";
    if (peek() && /^[A-Za-z_]/.test(peek()) ) next();
    if (peek() === "(") {
      while (peek() && next() !== ")");
    }
  }
  const value = (): unknown => {
    const t = next();
    if (t === undefined) throw new Error("Syntax Error: unexpected end");
    if (t.startsWith("$")) return vars[t.slice(1)];
    if (t.startsWith('"')) return JSON.parse(t);
    if (/^-?\d/.test(t)) return Number(t);
    if (t === "true" || t === "false") return t === "true";
    if (t === "null") return null;
    return t;
  };
  const selection = (): GqlField[] => {
    expect("{");
    const out: GqlField[] = [];
    while (peek() !== "}") {
      if (peek() === undefined) throw new Error('Syntax Error: expected "}"');
      let name = next();
      let alias: string | undefined;
      if (peek() === ":") {
        next();
        alias = name;
        name = next();
      }
      const args: Record<string, unknown> = {};
      if (peek() === "(") {
        next();
        while (peek() !== ")") {
          const k = next();
          expect(":");
          args[k] = value();
          if (peek() === ",") next();
        }
        next();
      }
      const fields = peek() === "{" ? selection() : [];
      out.push({ name, alias, args, fields });
      if (peek() === ",") next();
    }
    next();
    return out;
  };
  return { op, fields: selection() };
}
