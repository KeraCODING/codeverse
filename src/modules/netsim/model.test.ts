import { describe, expect, it } from "vitest";
import { simulate, transferMs, type NetParams } from "./model";

const base: NetParams = { rttMs: 100, mbps: 10, lossPct: 0, proto: "http1", tls: "1.3", dnsCached: false, serverMs: 50, htmlKb: 14, resources: 0, resourceKb: 50 };

describe("network simulator", () => {
  it("counts the textbook round trips for one HTML page", () => {
    const r = simulate(base);
    // DNS + TCP + TLS 1.3 + request = 4 round trips
    expect(r.roundTrips).toBe(4);
    expect(r.lanes[0].phases.map((p) => p.name)).toEqual(["dns", "tcp", "tls", "wait", "download"]);
    expect(r.lanes[0].phases[3].start).toBe(300);
  });
  it("TLS 1.2 costs one more round trip than 1.3, HTTP/3 merges the handshakes", () => {
    expect(simulate({ ...base, tls: "1.2" }).total - simulate(base).total).toBe(100);
    expect(simulate({ ...base, proto: "http3" }).total).toBeLessThan(simulate(base).total);
  });
  it("slow start: a bigger file needs more round trips; bandwidth caps the speed", () => {
    expect(transferMs(1_000_000, { rttMs: 100, mbps: 1000, lossPct: 0 })).toBeGreaterThan(transferMs(10_000, { rttMs: 100, mbps: 1000, lossPct: 0 }));
    expect(transferMs(1_000_000, { rttMs: 1, mbps: 8, lossPct: 0 })).toBeGreaterThanOrEqual(1000);
  });
  it("many small files load faster over HTTP/2 than HTTP/1.1, and loss hurts HTTP/2 more than HTTP/3", () => {
    const many = { ...base, resources: 30, resourceKb: 20 };
    expect(simulate({ ...many, proto: "http2" }).total).toBeLessThan(simulate(many).total);
    const lossy = { ...many, lossPct: 3 };
    expect(simulate({ ...lossy, proto: "http3" }).total).toBeLessThan(simulate({ ...lossy, proto: "http2" }).total);
  });
});
