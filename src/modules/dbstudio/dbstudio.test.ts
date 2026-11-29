import { describe, expect, it } from "vitest";
import { MiniMongo, MiniRedis, parseLoose, txScenario, buildBTree, bTreePath, ALLOWS } from "./nosql";
import { ddl, relationships, creationOrder, type Schema } from "./schema";
import { planTree, usesIndex, hasFullScan } from "./session";

const shop: Schema = {
  tables: [
    { name: "order_items", x: 0, y: 0, columns: [{ name: "order_id", type: "INTEGER", pk: true, ref: { table: "orders", column: "id" } }, { name: "product_id", type: "INTEGER", pk: true, ref: { table: "products", column: "id" } }, { name: "qty", type: "INTEGER", notNull: true }] },
    { name: "orders", x: 0, y: 0, columns: [{ name: "id", type: "INTEGER", pk: true }, { name: "user_id", type: "INTEGER", notNull: true, ref: { table: "users", column: "id" } }] },
    { name: "users", x: 0, y: 0, columns: [{ name: "id", type: "INTEGER", pk: true }, { name: "email", type: "TEXT", unique: true, notNull: true }] },
    { name: "products", x: 0, y: 0, columns: [{ name: "id", type: "INTEGER", pk: true }, { name: "price", type: "DECIMAL" }] },
    { name: "profiles", x: 0, y: 0, columns: [{ name: "user_id", type: "INTEGER", pk: true, ref: { table: "users", column: "id" } }] },
  ],
};

describe("database studio", () => {
  it("derives relationship kinds from foreign keys", () => {
    const r = relationships(shop);
    expect(r.find((x) => x.from === "orders")!.kind).toBe("1-N");
    expect(r.filter((x) => x.from === "order_items").every((x) => x.kind === "N-N")).toBe(true);
    expect(r.find((x) => x.from === "profiles")!.kind).toBe("1-1");
  });

  it("creates referenced tables first and writes dialect-specific DDL", () => {
    const order = creationOrder(shop).map((t) => t.name);
    expect(order.indexOf("users")).toBeLessThan(order.indexOf("orders"));
    expect(order.indexOf("orders")).toBeLessThan(order.indexOf("order_items"));
    const sqlite = ddl(shop, "sqlite");
    expect(sqlite).toContain('"id" INTEGER PRIMARY KEY');
    expect(sqlite).toContain('PRIMARY KEY ("order_id", "product_id")');
    expect(ddl(shop, "mysql")).toContain("AUTO_INCREMENT");
    expect(ddl(shop, "sqlserver")).toContain("IDENTITY(1,1)");
    expect(ddl(shop, "postgresql")).toContain("GENERATED ALWAYS AS IDENTITY");
  });

  it("reads query plans", () => {
    const plan = planTree([[2, 0, 0, "SEARCH users USING INTEGER PRIMARY KEY (rowid=?)"], [5, 0, 0, "SCAN orders"]]);
    expect(plan).toHaveLength(2);
    expect(usesIndex(plan)).toBe(true);
    expect(hasFullScan(plan)).toBe(true);
  });

  it("runs Mongo-style queries", () => {
    const db = new MiniMongo({ users: [{ name: "Aysel", age: 24, city: "Baku" }, { name: "Murad", age: 31, city: "Ganja" }, { name: "Leyla", age: 19, city: "Baku" }] });
    expect((db.run("db.users.find({ age: { $gt: 20 } }, { name: 1, _id: 0 }).sort({ age: -1 })") as unknown[])).toEqual([{ name: "Murad" }, { name: "Aysel" }]);
    expect(db.run("db.users.countDocuments({ city: 'Baku' })")).toBe(2);
    db.run("db.users.updateOne({ name: 'Leyla' }, { $inc: { age: 1 }, $set: { vip: true } })");
    expect((db.run("db.users.findOne({ name: 'Leyla' })") as { age: number; vip: boolean }).age).toBe(20);
    expect(db.run("db.users.find({ $or: [{ city: 'Ganja' }, { age: { $lt: 21 } }] }).limit(5)")).toHaveLength(2);
    db.run("db.logs.insertOne({ level: 'warn', msg: 'disk 90%', })");
    expect(db.run("show collections")).toEqual(["users", "logs"]);
    expect(() => db.run("users.find()")).toThrow();
    expect(parseLoose("{ a: 'x', b: [1, 2,], }")).toEqual({ a: "x", b: [1, 2] });
  });

  it("runs Redis-style commands with expiry", () => {
    const r = new MiniRedis();
    expect(r.run("SET page:views 10")).toBe("OK");
    expect(r.run("INCR page:views")).toBe("(integer) 11");
    expect(r.run("SET session abc EX 30")).toBe("OK");
    expect(r.run("TTL session")).toBe("(integer) 30");
    r.tick(31);
    expect(r.run("GET session")).toBe("(nil)");
    expect(r.run("RPUSH queue a b c")).toBe("(integer) 3");
    expect(r.run("LPOP queue")).toBe('"a"');
    expect(r.run("HSET user:1 name Aysel city Baku")).toBe("(integer) 2");
    expect(r.run("HGET user:1 city")).toBe('"Baku"');
    expect(() => r.run("INCR user:1")).toThrow(/WRONGTYPE|integer/);
    expect(() => r.run("FOO")).toThrow(/unknown command/);
  });

  it("models isolation levels", () => {
    expect(txScenario("dirty-read", "read-uncommitted").happened).toBe(true);
    expect(txScenario("dirty-read", "read-committed").happened).toBe(false);
    expect(txScenario("phantom", "repeatable-read").happened).toBe(true);
    expect(ALLOWS.serializable).toEqual([]);
  });

  it("builds a valid B-tree and finds keys", () => {
    const vals = [50, 20, 80, 10, 30, 60, 90, 25, 35, 70, 5, 15];
    const t = buildBTree(vals, 4);
    const all: number[] = [];
    const walk = (n: typeof t) => {
      expect(n.keys.length).toBeLessThanOrEqual(3);
      if (n.kids.length) expect(n.kids.length).toBe(n.keys.length + 1);
      n.kids.forEach(walk);
      all.push(...n.keys);
    };
    walk(t);
    expect(all.sort((a, b) => a - b)).toEqual([...vals].sort((a, b) => a - b));
    expect(bTreePath(t, 35).at(-1)!.found).toBe(true);
    expect(bTreePath(t, 36).at(-1)!.found).toBe(false);
  });
});
