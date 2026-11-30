import { describe, expect, it } from "vitest";
import * as M from "./math";

describe("physics of programming math", () => {
  it("number systems and two's complement", () => {
    expect(M.toBase(255n, 16)).toBe("FF");
    expect(M.twos(-1, 8)).toBe("11111111");
    expect(M.twos(-128, 8)).toBe("10000000");
    expect(M.twos(128, 8)).toBeNull();
    expect(M.fromTwos("11111110")).toBe(-2);
  });
  it("IEEE-754 float32 parts", () => {
    const f = M.float32(1);
    expect(f.sign + f.exponent).toBe("001111111");
    expect(f.unbiased).toBe(0);
    expect(M.float32(0.1).stored).not.toBe(0.1);
    expect(M.float32(-0).sign).toBe("1");
    expect(M.float32(Infinity).kind).toBe("inf");
  });
  it("boolean parser respects precedence and builds truth tables", () => {
    expect(M.truthTable("A or not A").kind).toBe("tautology");
    expect(M.truthTable("A && !A").kind).toBe("contradiction");
    const t = M.truthTable("A and B or C");
    expect(t.vars).toEqual(["A", "B", "C"]);
    expect(t.rows.filter((r) => r.out).length).toBe(5);
    expect(M.truthTable("A -> B").rows.map((r) => r.out)).toEqual([true, true, false, true]);
    expect(M.truthTable("(A ^ B)").rows.map((r) => r.out)).toEqual([false, true, true, false]);
    expect(() => M.parseBool("A and")).toThrow();
    expect(() => M.parseBool("A $ B")).toThrow();
  });
  it("matrices", () => {
    const r = M.apply(M.rotation(90), [1, 0]);
    expect(r[0]).toBeCloseTo(0);
    expect(r[1]).toBeCloseTo(1);
    expect(M.det([2, 0, 0, 3])).toBe(6);
    expect(M.mul(M.rotation(30), M.rotation(60))[1]).toBeCloseTo(M.rotation(90)[1]);
    expect(M.angleBetween([1, 0], [0, 2])).toBeCloseTo(90);
  });
  it("probability", () => {
    const d = M.diceDistribution(2);
    expect(d.get(7)).toBeCloseTo(6 / 36);
    expect([...d.values()].reduce((a, b) => a + b)).toBeCloseTo(1);
    const pi = M.monteCarloPi(200000, M.mulberry(1)).estimate;
    expect(Math.abs(pi - Math.PI)).toBeLessThan(0.02);
  });
  it("geometry", () => {
    const hull = M.convexHull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1], [1, 0.5]]);
    expect(hull).toHaveLength(4);
    expect(M.polygonArea(hull)).toBe(4);
    expect(M.pointInPolygon([1, 1], hull)).toBe(true);
    expect(M.pointInPolygon([3, 1], hull)).toBe(false);
    expect(M.segmentsIntersect([0, 0], [2, 2], [0, 2], [2, 0])).toBe(true);
    expect(M.segmentsIntersect([0, 0], [1, 0], [0, 1], [1, 1])).toBe(false);
  });
  it("integrators: explicit Euler gains energy, Verlet conserves it", () => {
    const e = M.simulateSpring("euler", 1000, 0.05).energy;
    const v = M.simulateSpring("verlet", 1000, 0.05).energy;
    expect(e[e.length - 1]).toBeGreaterThan(e[0] * 2);
    expect(Math.abs(v[v.length - 1] - v[0]) / v[0]).toBeLessThan(0.01);
  });
  it("elastic collisions conserve kinetic energy", () => {
    const balls: M.Ball[] = [{ x: 50, y: 50, vx: 30, vy: 0, r: 10, m: 1 }, { x: 80, y: 52, vx: -20, vy: 0, r: 10, m: 2 }];
    const e0 = M.stepBalls(balls, 0, 200, 200);
    let e = e0;
    for (let i = 0; i < 500; i++) e = M.stepBalls(balls, 0.01, 200, 200);
    expect(e).toBeCloseTo(e0, 6);
  });
  it("numerical methods converge, Newton faster than bisection", () => {
    for (const fn of M.FUNCTIONS) {
      const b = M.bisection(fn.f, fn.a, fn.b);
      const n = M.newton(fn.f, fn.df, fn.x0);
      expect(b[b.length - 1].mid).toBeCloseTo(fn.exactRoot!, 8);
      expect(n[n.length - 1].x).toBeCloseTo(fn.exactRoot!, 10);
      expect(n.length).toBeLessThan(b.length);
      const err = (v: number) => Math.abs(v - fn.integral!);
      expect(err(M.simpson(fn.f, fn.a, fn.b, 16))).toBeLessThanOrEqual(err(M.trapezoid(fn.f, fn.a, fn.b, 16)) + 1e-12);
    }
  });
});
