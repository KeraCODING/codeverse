import { MockApi, type ApiRequest, type ApiResponse } from "./mock";

export const mockApi = new MockApi();
const STATUS: Record<number, string> = { 200: "OK", 201: "Created", 204: "No Content", 400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 405: "Method Not Allowed", 409: "Conflict", 422: "Unprocessable Entity", 500: "Internal Server Error" };

export const isTauri = () => typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Replaces {{name}} with environment variables. Unknown names are left as they are. */
export function substitute(text: string, vars: Record<string, string>) {
  return text.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (m, k: string) => (k in vars ? vars[k] : m));
}

export function prettyBody(body: string, contentType = ""): string {
  if (/json/.test(contentType) || /^\s*[{[]/.test(body)) {
    try {
      return JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      /* not JSON */
    }
  }
  if (/xml/.test(contentType) || /^\s*</.test(body)) {
    let depth = 0;
    return body
      .replace(/>\s*</g, "><")
      .split(/(?=<)|(?<=>)/)
      .filter((x) => x.trim())
      .map((part) => {
        if (/^<\//.test(part)) depth = Math.max(0, depth - 1);
        const line = "  ".repeat(depth) + part;
        if (/^<[^!?/][^>]*[^/]>$/.test(part) && !/^<[^>]+>[^<]+$/.test(part)) depth++;
        return line;
      })
      .join("\n");
  }
  return body;
}

export async function send(req: ApiRequest, timeoutMs = 30000): Promise<ApiResponse> {
  const started = performance.now();
  if (req.url.startsWith("mock://")) {
    const r = mockApi.handle(req);
    await new Promise((res) => setTimeout(res, (r.delay ?? 0) + 25 + Math.random() * 40));
    const body = r.raw ?? (r.body === null ? "" : JSON.stringify(r.body));
    const ms = Math.round(performance.now() - started);
    return {
      status: r.status,
      statusText: STATUS[r.status] ?? "",
      headers: { "content-type": r.contentType ?? (body ? "application/json; charset=utf-8" : ""), "content-length": String(new TextEncoder().encode(body).length), server: "codeverse-mock", ...(r.headers ?? {}) },
      body,
      ms,
      ttfb: Math.round(ms * 0.8),
      size: new TextEncoder().encode(body).length,
    };
  }
  if (!/^https?:\/\//i.test(req.url)) return { status: 0, statusText: "", headers: {}, body: "", ms: 0, size: 0, error: "URL must start with http://, https:// or mock://api" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const f = isTauri() ? (await import("@tauri-apps/plugin-http")).fetch : window.fetch.bind(window);
    const res = await f(req.url, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body, signal: ctrl.signal });
    const ttfb = Math.round(performance.now() - started);
    const buf = new Uint8Array(await res.arrayBuffer());
    const headers: Record<string, string> = {};
    res.headers.forEach((v, k) => (headers[k] = v));
    const body = new TextDecoder().decode(buf.slice(0, 2_000_000));
    return { status: res.status, statusText: res.statusText || STATUS[res.status] || "", headers, body, ms: Math.round(performance.now() - started), ttfb, size: buf.length };
  } catch (e) {
    const msg = (e as Error).name === "AbortError" ? `Timed out after ${timeoutMs / 1000} s` : String((e as Error).message ?? e);
    return { status: 0, statusText: "", headers: {}, body: "", ms: Math.round(performance.now() - started), size: 0, error: isTauri() ? msg : `${msg} — in the browser preview, cross-origin requests may be blocked by CORS; the desktop app sends them directly.` };
  } finally {
    clearTimeout(timer);
  }
}

// ------------------------------------------------------------------ WebSocket
export interface WsConn {
  send: (text: string) => void;
  close: () => void;
}

export async function openSocket(url: string, onMessage: (text: string) => void, onClose: (why: string) => void): Promise<WsConn> {
  if (url.startsWith("mock://echo")) {
    let open = true;
    setTimeout(() => open && onMessage(JSON.stringify({ type: "welcome", note: "mock echo server: every message comes back" })), 50);
    return {
      send: (text) => setTimeout(() => open && onMessage(`echo: ${text}`), 80),
      close: () => {
        open = false;
        onClose("closed");
      },
    };
  }
  if (!/^wss?:\/\//.test(url)) throw new Error("URL must start with ws://, wss:// or mock://echo");
  if (isTauri()) {
    const WebSocket = (await import("@tauri-apps/plugin-websocket")).default;
    const ws = await WebSocket.connect(url);
    ws.addListener((m) => {
      if (m.type === "Text") onMessage(m.data);
      else if (m.type === "Binary") onMessage(`<binary ${m.data.length} bytes>`);
      else if (m.type === "Close") onClose(m.data?.reason || "closed by server");
    });
    return { send: (text) => void ws.send(text), close: () => void ws.disconnect().then(() => onClose("closed")) };
  }
  const ws = new WebSocket(url);
  await new Promise<void>((resolve, reject) => {
    ws.onopen = () => resolve();
    ws.onerror = () => reject(new Error("connection failed"));
  });
  ws.onmessage = (e) => onMessage(typeof e.data === "string" ? e.data : "<binary>");
  ws.onclose = (e) => onClose(e.reason || `closed (${e.code})`);
  return { send: (text) => ws.send(text), close: () => ws.close() };
}
