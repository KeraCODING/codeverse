// Network Simulator model: how long a page takes to load over a given network, phase by phase.
// It uses the standard textbook model (round trips for DNS, TCP, TLS and HTTP; TCP slow start from
// an initial window of 10 segments; bandwidth limits; one extra round trip per expected loss event),
// so results are explainable, not a packet-level emulation.

export type Proto = "http1" | "http2" | "http3";
export interface NetParams {
  rttMs: number; mbps: number; lossPct: number; proto: Proto; tls: "none" | "1.2" | "1.3";
  dnsCached: boolean; serverMs: number; htmlKb: number; resources: number; resourceKb: number;
}
export interface Phase { name: "dns" | "tcp" | "tls" | "quic" | "wait" | "download"; start: number; end: number }
export interface Lane { label: string; phases: Phase[] }
export interface Result { lanes: Lane[]; total: number; roundTrips: number; bytes: number }

const MSS = 1460;
const INIT_CWND = 10; // segments (RFC 6928)

/** Time to move `bytes` once the request is sent: slow-start rounds vs the bandwidth limit, plus loss. */
export function transferMs(bytes: number, p: Pick<NetParams, "rttMs" | "mbps" | "lossPct">, warm = false): number {
  const segments = Math.max(1, Math.ceil(bytes / MSS));
  let cwnd = warm ? INIT_CWND * 4 : INIT_CWND;
  let sent = 0, rounds = 0;
  while (sent < segments) { sent += cwnd; cwnd *= 2; rounds++; }
  const wire = (bytes * 8) / (p.mbps * 1000); // ms
  const slowStart = Math.max(0, rounds - 1) * p.rttMs;
  const lossEvents = segments * (p.lossPct / 100);
  return Math.max(wire, slowStart + wire / Math.max(1, rounds)) + lossEvents * p.rttMs;
}

export function simulate(p: NetParams): Result {
  const rtt = p.rttMs;
  const lanes: Lane[] = [];
  let t = 0, rts = 0;
  const main: Phase[] = [];
  const push = (arr: Phase[], name: Phase["name"], dur: number) => { arr.push({ name, start: t, end: t + dur }); t += dur; };
  if (!p.dnsCached) { push(main, "dns", rtt); rts++; }
  const handshake = (arr: Phase[]) => {
    if (p.proto === "http3") { push(arr, "quic", rtt); rts++; return; } // QUIC + TLS 1.3 in one round trip
    push(arr, "tcp", rtt); rts++;
    if (p.tls === "1.2") { push(arr, "tls", 2 * rtt); rts += 2; }
    else if (p.tls === "1.3") { push(arr, "tls", rtt); rts++; }
  };
  handshake(main);
  push(main, "wait", rtt + p.serverMs); rts++;
  push(main, "download", transferMs(p.htmlKb * 1024, p));
  lanes.push({ label: "HTML", phases: main });
  const afterHtml = t;
  let end = afterHtml;

  const n = Math.max(0, Math.round(p.resources));
  const res = p.resourceKb * 1024;
  if (n > 0) {
    if (p.proto === "http1") {
      // Browsers open up to 6 connections per host; each extra connection pays its own handshake.
      const conns = Math.min(6, n);
      const per = Array.from({ length: conns }, (_, i) => ({ t: afterHtml, fresh: i > 0 }));
      for (let i = 0; i < n; i++) {
        const c = per.reduce((a, b) => (b.t < a.t ? b : a));
        const ph: Phase[] = [];
        t = c.t;
        if (c.fresh) { handshake(ph); c.fresh = false; }
        push(ph, "wait", rtt + p.serverMs);
        push(ph, "download", transferMs(res, p, true));
        c.t = t;
        end = Math.max(end, t);
        if (i < 12) lanes.push({ label: `#${i + 1}`, phases: ph });
      }
      rts += Math.ceil(n / conns) + (conns - 1) * (p.tls === "1.2" ? 3 : p.tls === "1.3" ? 2 : 1);
    } else {
      // One multiplexed connection: all requests share one round trip and the bandwidth.
      t = afterHtml;
      const shared = transferMs(res * n, p, true);
      // HTTP/2 over TCP: a lost packet stalls every stream (head-of-line blocking).
      const hol = p.proto === "http2" ? Math.ceil((res * n) / MSS) * (p.lossPct / 100) * rtt * 0.5 : 0;
      for (let i = 0; i < Math.min(n, 12); i++) {
        const ph: Phase[] = [];
        t = afterHtml;
        push(ph, "wait", rtt + p.serverMs);
        push(ph, "download", shared + hol);
        lanes.push({ label: `#${i + 1}`, phases: ph });
      }
      end = afterHtml + rtt + p.serverMs + shared + hol;
      rts++;
    }
  }
  return { lanes, total: Math.round(end), roundTrips: rts, bytes: p.htmlKb * 1024 + n * res };
}

export const PRESETS: Record<string, Pick<NetParams, "rttMs" | "mbps" | "lossPct">> = {
  fiber: { rttMs: 10, mbps: 500, lossPct: 0 },
  wifi: { rttMs: 30, mbps: 80, lossPct: 0.2 },
  fourG: { rttMs: 70, mbps: 20, lossPct: 0.5 },
  threeG: { rttMs: 200, mbps: 1.6, lossPct: 1 },
  satellite: { rttMs: 600, mbps: 25, lossPct: 1 },
  bad: { rttMs: 300, mbps: 0.5, lossPct: 5 },
};
