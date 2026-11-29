import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { useActivity } from "../../core/activity/activity";
import { isTauri, openSocket, prettyBody, send, substitute, type WsConn } from "./http";
import type { ApiResponse } from "./mock";
import "./apistudio.css";

interface KV {
  key: string;
  value: string;
  on: boolean;
}
interface Auth {
  type: "none" | "bearer" | "basic" | "apikey";
  token: string;
  user: string;
  pass: string;
  keyName: string;
  keyValue: string;
  keyIn: "header" | "query";
}
export interface Req {
  id: string;
  name: string;
  method: string;
  url: string;
  params: KV[];
  headers: KV[];
  auth: Auth;
  bodyType: "none" | "json" | "xml" | "text" | "form" | "graphql";
  body: string;
  gqlQuery: string;
  gqlVars: string;
  doc: string;
}
interface Collection {
  id: string;
  name: string;
  requests: Req[];
}
interface Env {
  id: string;
  name: string;
  vars: KV[];
}
interface HistoryItem {
  at: number;
  method: string;
  url: string;
  status: number;
  ms: number;
  req: Req;
}

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];
const uid = () => Math.random().toString(36).slice(2, 10);
const noAuth: Auth = { type: "none", token: "", user: "", pass: "", keyName: "X-API-Key", keyValue: "", keyIn: "header" };
const newReq = (p: Partial<Req> = {}): Req => ({ id: uid(), name: "New request", method: "GET", url: "{{base}}/users", params: [], headers: [], auth: { ...noAuth }, bodyType: "none", body: "", gqlQuery: "", gqlVars: "{}", doc: "", ...p });

const STARTER: Collection[] = [
  {
    id: "practice",
    name: "Practice API (offline)",
    requests: [
      newReq({ id: "p1", name: "List users", url: "{{base}}/users", doc: "Returns every user. Supports ?city=Baku." }),
      newReq({ id: "p2", name: "Filter by city", url: "{{base}}/users", params: [{ key: "city", value: "Baku", on: true }] }),
      newReq({ id: "p3", name: "Create user", method: "POST", url: "{{base}}/users", bodyType: "json", body: '{\n  "name": "Nigar",\n  "email": "nigar@mail.az",\n  "city": "Baku"\n}', doc: "201 Created + Location header. 422 when name/email is missing, 409 when the email exists." }),
      newReq({ id: "p4", name: "Update (PATCH)", method: "PATCH", url: "{{base}}/users/2", bodyType: "json", body: '{ "city": "Baku" }' }),
      newReq({ id: "p5", name: "Delete user", method: "DELETE", url: "{{base}}/users/3" }),
      newReq({ id: "p6", name: "Login", method: "POST", url: "{{base}}/login", bodyType: "json", body: '{ "username": "admin", "password": "secret" }', doc: "Returns a token for GET /me." }),
      newReq({ id: "p7", name: "Who am I (Bearer)", url: "{{base}}/me", auth: { ...noAuth, type: "bearer", token: "{{token}}" } }),
      newReq({ id: "p8", name: "XML response", url: "{{base}}/xml" }),
      newReq({ id: "p9", name: "Server error (500)", url: "{{base}}/error" }),
      newReq({ id: "p10", name: "GraphQL query", method: "POST", url: "{{base}}/graphql", bodyType: "graphql", gqlQuery: "query ($id: Int) {\n  user(id: $id) {\n    name\n    email\n    todos { title done }\n  }\n}", gqlVars: '{ "id": 1 }' }),
      newReq({ id: "p11", name: "Public API (internet)", url: "https://api.github.com/repos/tauri-apps/tauri", doc: "A real HTTPS request — needs internet." }),
    ],
  },
];
const STARTER_ENVS: Env[] = [{ id: "local", name: "Practice", vars: [{ key: "base", value: "mock://api", on: true }, { key: "token", value: "demo-token-123", on: true }] }];

export default function ApiStudioPage() {
  const { t } = useI18n();
  useActivity("apistudio", "main", t("module.apistudio.title"), "#/apistudio");
  const [cols, setCols] = useLocalState<Collection[]>("cv.api.collections", STARTER);
  const [envs, setEnvs] = useLocalState<Env[]>("cv.api.envs", STARTER_ENVS);
  const [envId, setEnvId] = useLocalState<string>("cv.api.env", "local");
  const [history, setHistory] = useLocalState<HistoryItem[]>("cv.api.history", []);
  const [mode, setMode] = useState<"http" | "ws" | "docs" | "env">("http");
  const [req, setReq] = useState<Req>(() => structuredClone(STARTER[0].requests[0]));
  const [res, setRes] = useState<ApiResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"params" | "headers" | "auth" | "body" | "docs">("params");
  const [rtab, setRtab] = useState<"body" | "headers" | "lifecycle">("body");
  const [docCol, setDocCol] = useState(cols[0]?.id ?? "");
  const env = envs.find((e) => e.id === envId);
  const vars = useMemo(() => Object.fromEntries((env?.vars ?? []).filter((v) => v.on).map((v) => [v.key, v.value])), [env]);

  const build = () => {
    const sub = (s: string) => substitute(s, vars);
    let url = sub(req.url.trim());
    const qs = req.params.filter((p) => p.on && p.key).map((p) => `${encodeURIComponent(sub(p.key))}=${encodeURIComponent(sub(p.value))}`);
    if (req.auth.type === "apikey" && req.auth.keyIn === "query") qs.push(`${encodeURIComponent(sub(req.auth.keyName))}=${encodeURIComponent(sub(req.auth.keyValue))}`);
    if (qs.length) url += (url.includes("?") ? "&" : "?") + qs.join("&");
    const headers: Record<string, string> = {};
    for (const h of req.headers) if (h.on && h.key) headers[sub(h.key)] = sub(h.value);
    if (req.auth.type === "bearer") headers.Authorization = `Bearer ${sub(req.auth.token)}`;
    if (req.auth.type === "basic") headers.Authorization = `Basic ${btoa(unescape(encodeURIComponent(`${sub(req.auth.user)}:${sub(req.auth.pass)}`)))}`;
    if (req.auth.type === "apikey" && req.auth.keyIn === "header") headers[sub(req.auth.keyName)] = sub(req.auth.keyValue);
    let body: string | undefined;
    if (req.bodyType === "json") (body = sub(req.body)), (headers["Content-Type"] ??= "application/json");
    if (req.bodyType === "xml") (body = sub(req.body)), (headers["Content-Type"] ??= "application/xml");
    if (req.bodyType === "text") (body = sub(req.body)), (headers["Content-Type"] ??= "text/plain");
    if (req.bodyType === "form") (body = sub(req.body)), (headers["Content-Type"] ??= "application/x-www-form-urlencoded");
    if (req.bodyType === "graphql") {
      let variables = {};
      try {
        variables = JSON.parse(sub(req.gqlVars || "{}"));
      } catch {
        /* reported below */
      }
      body = JSON.stringify({ query: sub(req.gqlQuery), variables });
      headers["Content-Type"] = "application/json";
    }
    return { method: req.method, url, headers, body };
  };

  const go = async () => {
    if (req.bodyType === "json") {
      try {
        JSON.parse(substitute(req.body, vars));
      } catch (e) {
        return setRes({ status: 0, statusText: "", headers: {}, body: "", ms: 0, size: 0, error: `${t("apistudio.badJson")}: ${(e as Error).message}` });
      }
    }
    setBusy(true);
    setRes(null);
    const b = build();
    const r = await send(b);
    setBusy(false);
    setRes(r);
    setRtab(r.error ? "lifecycle" : "body");
    setHistory((h) => [{ at: Date.now(), method: b.method, url: b.url, status: r.status, ms: r.ms, req: structuredClone(req) }, ...h].slice(0, 30));
    // capture a token from a login response for convenience
    try {
      const tok = JSON.parse(r.body)?.token;
      if (typeof tok === "string" && env) setEnvs((all) => all.map((e) => (e.id === env.id ? { ...e, vars: [...e.vars.filter((v) => v.key !== "token"), { key: "token", value: tok, on: true }] } : e)));
    } catch {
      /* not JSON */
    }
  };

  const saveToCollection = (colId: string) =>
    setCols((all) => all.map((c) => (c.id === colId ? { ...c, requests: c.requests.some((r) => r.id === req.id) ? c.requests.map((r) => (r.id === req.id ? structuredClone(req) : r)) : [...c.requests, structuredClone(req)] } : c)));
  const exportCols = () => {
    const blob = new Blob([JSON.stringify({ format: "codeverse-api/1", collections: cols, environments: envs }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "api-collections.json";
    a.click();
  };
  const importCols = async (f: File | undefined) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data.collections)) throw new Error("no collections");
      setCols((all) => [...all, ...data.collections.map((c: Collection) => ({ ...c, id: uid(), requests: (c.requests ?? []).map((r: Req) => ({ ...newReq(), ...r, id: uid() })) }))]);
      if (Array.isArray(data.environments)) setEnvs((all) => [...all, ...data.environments.map((e: Env) => ({ ...e, id: uid() }))]);
    } catch (e) {
      alertMsg(`${t("apistudio.importFailed")}: ${(e as Error).message}`);
    }
  };
  const [notice, alertMsg] = useState("");

  const ok = res && !res.error && res.status >= 200 && res.status < 400;
  return (
    <section className="page api" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.apistudio.title")}</h1>
        <p className="muted">{t("apistudio.intro")}</p>
        {!isTauri() && <p className="small muted">{t("apistudio.browserNote")}</p>}
      </header>
      <div className="tabs" role="tablist">
        {(["http", "ws", "docs", "env"] as const).map((m) => (
          <button key={m} type="button" role="tab" className="tab" aria-selected={mode === m} onClick={() => setMode(m)}>
            {t(`apistudio.mode.${m}`)}
          </button>
        ))}
      </div>
      {notice && <p className="lab-feedback bad">{notice}</p>}
      {mode === "http" && (
        <div className="api-layout mt">
          <aside className="card api-side">
            <div className="row between">
              <span className="lab-section-title">{t("apistudio.collections")}</span>
              <button type="button" className="icon-btn" title={t("apistudio.newCollection")} onClick={() => setCols((c) => [...c, { id: uid(), name: `Collection ${c.length + 1}`, requests: [] }])}>
                +
              </button>
            </div>
            {cols.map((c) => (
              <details key={c.id} open>
                <summary className="small">
                  <b>{c.name}</b> <span className="muted">({c.requests.length})</span>
                </summary>
                <ul className="lab-list">
                  {c.requests.map((r) => (
                    <li key={r.id} className="api-item">
                      <button type="button" className="lab-list-btn small" aria-current={r.id === req.id} onClick={() => (setReq(structuredClone(r)), setRes(null))}>
                        <span className={`api-m m-${r.method}`}>{r.method}</span> <span className="api-name">{r.name}</span>
                      </button>
                      <button type="button" className="icon-btn" aria-label={t("lab.delete")} onClick={() => setCols((all) => all.map((x) => (x.id === c.id ? { ...x, requests: x.requests.filter((y) => y.id !== r.id) } : x)))}>
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="row wrap small">
                  <button type="button" className="btn" onClick={() => saveToCollection(c.id)}>
                    {t("apistudio.saveHere")}
                  </button>
                  {c.id !== "practice" && (
                    <button type="button" className="btn" onClick={() => setCols((all) => all.filter((x) => x.id !== c.id))}>
                      {t("lab.delete")}
                    </button>
                  )}
                </div>
              </details>
            ))}
            <div className="row wrap mt small">
              <button type="button" className="btn" onClick={exportCols}>
                ⬇ {t("lab.export")}
              </button>
              <label className="btn">
                ⬆ {t("lab.import")}
                <input type="file" accept="application/json,.json" hidden onChange={(e) => importCols(e.target.files?.[0])} />
              </label>
            </div>
            <div className="lab-section-title mt">{t("apistudio.history")}</div>
            <ul className="lab-list">
              {history.slice(0, 12).map((h) => (
                <li key={h.at}>
                  <button type="button" className="lab-list-btn small" onClick={() => setReq(structuredClone(h.req))}>
                    <span className={`api-m m-${h.method}`}>{h.method}</span>
                    <span className="api-name">{h.url.replace(/^https?:\/\/|^mock:\/\/api/, "")}</span>
                    <span className={`lab-pill ${h.status >= 200 && h.status < 400 ? "ok" : "bad"}`}>{h.status || "ERR"}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>
          <div className="api-main">
            <div className="card">
              <input className="lab-input api-reqname" value={req.name} onChange={(e) => setReq({ ...req, name: e.target.value })} aria-label={t("lab.name")} />
              <form className="api-line" onSubmit={(e) => (e.preventDefault(), go())}>
                <select className="lab-select" value={req.method} onChange={(e) => setReq({ ...req, method: e.target.value })} aria-label={t("apistudio.method")}>
                  {METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <input className="lab-input lab-mono api-url" value={req.url} onChange={(e) => setReq({ ...req, url: e.target.value })} aria-label="URL" spellCheck={false} />
                <select className="lab-select" value={envId} onChange={(e) => setEnvId(e.target.value)} aria-label={t("apistudio.environment")}>
                  {envs.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
                </select>
                <button className="btn primary" disabled={busy}>
                  {busy ? "…" : t("apistudio.send")}
                </button>
              </form>
              <p className="small muted lab-mono api-resolved">→ {build().method} {build().url}</p>
              <div className="tabs" role="tablist">
                {(["params", "headers", "auth", "body", "docs"] as const).map((x) => (
                  <button key={x} type="button" role="tab" className="tab" aria-selected={tab === x} onClick={() => setTab(x)}>
                    {t(`apistudio.tab.${x}`)}
                  </button>
                ))}
              </div>
              <div className="mt">
                {tab === "params" && <KVEditor rows={req.params} onChange={(params) => setReq({ ...req, params })} />}
                {tab === "headers" && <KVEditor rows={req.headers} onChange={(headers) => setReq({ ...req, headers })} />}
                {tab === "auth" && <AuthEditor auth={req.auth} onChange={(auth) => setReq({ ...req, auth })} />}
                {tab === "body" && (
                  <div>
                    <div className="row wrap">
                      {(["none", "json", "xml", "text", "form", "graphql"] as const).map((b) => (
                        <label key={b} className="small">
                          <input type="radio" checked={req.bodyType === b} onChange={() => setReq({ ...req, bodyType: b, method: b === "graphql" ? "POST" : req.method })} /> {b === "form" ? "x-www-form-urlencoded" : b === "graphql" ? "GraphQL" : b.toUpperCase()}
                        </label>
                      ))}
                    </div>
                    {req.bodyType === "graphql" ? (
                      <div className="lab-grid-2 mt">
                        <textarea className="lab-textarea" rows={8} value={req.gqlQuery} onChange={(e) => setReq({ ...req, gqlQuery: e.target.value })} spellCheck={false} aria-label="GraphQL query" />
                        <textarea className="lab-textarea" rows={8} value={req.gqlVars} onChange={(e) => setReq({ ...req, gqlVars: e.target.value })} spellCheck={false} aria-label="GraphQL variables" />
                      </div>
                    ) : req.bodyType !== "none" ? (
                      <textarea className="lab-textarea mt" rows={8} value={req.body} onChange={(e) => setReq({ ...req, body: e.target.value })} spellCheck={false} aria-label={t("apistudio.tab.body")} placeholder={req.bodyType === "form" ? "name=Aysel&city=Baku" : ""} />
                    ) : null}
                  </div>
                )}
                {tab === "docs" && <textarea className="lab-textarea" rows={5} value={req.doc} onChange={(e) => setReq({ ...req, doc: e.target.value })} placeholder={t("apistudio.docPlaceholder")} />}
              </div>
            </div>
            <div className="card mt" aria-live="polite">
              {!res && !busy && <p className="muted small">{t("apistudio.noResponse")}</p>}
              {busy && <Lifecycle running />}
              {res && (
                <>
                  <div className="row wrap api-status">
                    <span className={`lab-pill ${ok ? "ok" : "bad"}`}>{res.error ? "ERROR" : `${res.status} ${res.statusText}`}</span>
                    <span className="small muted">{res.ms} ms</span>
                    <span className="small muted">{formatBytes(res.size)}</span>
                    {res.status > 0 && <span className="small muted">{t(`apistudio.statusClass.${Math.floor(res.status / 100)}`)}</span>}
                  </div>
                  {res.error && <p className="lab-feedback bad">{res.error}</p>}
                  <div className="tabs" role="tablist">
                    {(["body", "headers", "lifecycle"] as const).map((x) => (
                      <button key={x} type="button" role="tab" className="tab" aria-selected={rtab === x} onClick={() => setRtab(x)}>
                        {t(`apistudio.rtab.${x}`)}
                      </button>
                    ))}
                  </div>
                  {rtab === "body" && <pre className="lab-mono api-body">{prettyBody(res.body, res.headers["content-type"]) || "∅"}</pre>}
                  {rtab === "headers" && (
                    <table className="lab-table small mt">
                      <tbody>
                        {Object.entries(res.headers).map(([k, v]) => (
                          <tr key={k}>
                            <th>{k}</th>
                            <td className="lab-mono">{v}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {rtab === "lifecycle" && <Lifecycle res={res} />}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {mode === "ws" && <WsPanel />}
      {mode === "docs" && (
        <div className="card mt">
          <div className="lab-toolbar">
            <select className="lab-select" value={docCol} onChange={(e) => setDocCol(e.target.value)} aria-label={t("apistudio.collections")}>
              {cols.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button type="button" className="btn" onClick={() => download(`${docCol}.md`, apiDoc(cols.find((c) => c.id === docCol)))}>
              ⬇ Markdown
            </button>
          </div>
          <pre className="lab-mono api-body">{apiDoc(cols.find((c) => c.id === docCol))}</pre>
        </div>
      )}
      {mode === "env" && (
        <div className="lab-grid-2 mt">
          {envs.map((e) => (
            <div key={e.id} className="card">
              <div className="row between">
                <input className="lab-input" value={e.name} onChange={(ev) => setEnvs((all) => all.map((x) => (x.id === e.id ? { ...x, name: ev.target.value } : x)))} aria-label={t("lab.name")} />
                <label className="small">
                  <input type="radio" checked={envId === e.id} onChange={() => setEnvId(e.id)} /> {t("apistudio.active")}
                </label>
              </div>
              <KVEditor rows={e.vars} onChange={(vars) => setEnvs((all) => all.map((x) => (x.id === e.id ? { ...x, vars } : x)))} />
              <p className="small muted">{t("apistudio.envHelp", { v: "{{name}}", tk: "{{token}}" })}</p>
            </div>
          ))}
          <button type="button" className="btn" onClick={() => setEnvs((all) => [...all, { id: uid(), name: `Env ${all.length + 1}`, vars: [{ key: "base", value: "https://", on: true }] }])}>
            + {t("apistudio.newEnv")}
          </button>
        </div>
      )}
    </section>
  );
}

function KVEditor({ rows, onChange }: { rows: KV[]; onChange: (r: KV[]) => void }) {
  const { t } = useI18n();
  const set = (i: number, p: Partial<KV>) => onChange(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <div>
      <table className="lab-table small">
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <input type="checkbox" checked={r.on} onChange={(e) => set(i, { on: e.target.checked })} aria-label={t("apistudio.enabled")} />
              </td>
              <td>
                <input className="lab-input lab-mono" value={r.key} onChange={(e) => set(i, { key: e.target.value })} placeholder="key" />
              </td>
              <td>
                <input className="lab-input lab-mono" value={r.value} onChange={(e) => set(i, { value: e.target.value })} placeholder="value" style={{ width: "100%" }} />
              </td>
              <td>
                <button type="button" className="icon-btn" onClick={() => onChange(rows.filter((_, j) => j !== i))} aria-label={t("lab.delete")}>
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button type="button" className="btn mt" onClick={() => onChange([...rows, { key: "", value: "", on: true }])}>
        + {t("lab.add")}
      </button>
    </div>
  );
}

function AuthEditor({ auth, onChange }: { auth: Auth; onChange: (a: Auth) => void }) {
  const { t } = useI18n();
  return (
    <div className="form-grid">
      <label className="small">
        {t("apistudio.authType")}{" "}
        <select className="lab-select" value={auth.type} onChange={(e) => onChange({ ...auth, type: e.target.value as Auth["type"] })}>
          <option value="none">None</option>
          <option value="bearer">Bearer token</option>
          <option value="basic">Basic auth</option>
          <option value="apikey">API key</option>
        </select>
      </label>
      {auth.type === "bearer" && <input className="lab-input lab-mono" value={auth.token} onChange={(e) => onChange({ ...auth, token: e.target.value })} placeholder="token or {{token}}" />}
      {auth.type === "basic" && (
        <>
          <input className="lab-input" value={auth.user} onChange={(e) => onChange({ ...auth, user: e.target.value })} placeholder="username" autoComplete="off" />
          <input className="lab-input" type="password" value={auth.pass} onChange={(e) => onChange({ ...auth, pass: e.target.value })} placeholder="password" autoComplete="off" />
        </>
      )}
      {auth.type === "apikey" && (
        <>
          <input className="lab-input lab-mono" value={auth.keyName} onChange={(e) => onChange({ ...auth, keyName: e.target.value })} placeholder="X-API-Key" />
          <input className="lab-input lab-mono" value={auth.keyValue} onChange={(e) => onChange({ ...auth, keyValue: e.target.value })} placeholder="value or {{apiKey}}" />
          <select className="lab-select" value={auth.keyIn} onChange={(e) => onChange({ ...auth, keyIn: e.target.value as Auth["keyIn"] })}>
            <option value="header">header</option>
            <option value="query">query</option>
          </select>
        </>
      )}
      <p className="small muted">{t("apistudio.authNote")}</p>
    </div>
  );
}

function Lifecycle({ res, running }: { res?: ApiResponse; running?: boolean }) {
  const { t } = useI18n();
  const stages = ["prepare", "connect", "send", "wait", "download", "done"] as const;
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const id = setInterval(() => setShown((s) => (s >= stages.length ? s : s + 1)), running ? 350 : 220);
    return () => clearInterval(id);
  }, [res, running, stages.length]);
  const total = res?.ms || 1;
  const ttfb = res?.ttfb ?? total;
  const widths = res ? { prepare: 2, connect: 0, send: 0, wait: (ttfb / total) * 92, download: ((total - ttfb) / total) * 92 + 2, done: 4 } : null;
  return (
    <div className="api-life">
      <div className="api-life-steps">
        {stages.map((s, i) => (
          <span key={s} className={`api-life-step${i < shown ? (res?.error && s !== "prepare" ? " fail" : " on") : ""}${running && i === shown % stages.length ? " pulse" : ""}`}>
            {t(`apistudio.life.${s}`)}
          </span>
        ))}
      </div>
      {res && widths && !res.error && (
        <>
          <div className="api-life-bar" aria-hidden="true">
            <span className="w" style={{ width: `${widths.wait}%` }} />
            <span className="d" style={{ width: `${widths.download}%` }} />
          </div>
          <p className="small muted">{t("apistudio.lifeNumbers", { ttfb, dl: total - ttfb, total })}</p>
        </>
      )}
      <p className="small">{t("apistudio.lifeExplain")}</p>
    </div>
  );
}

function WsPanel() {
  const { t } = useI18n();
  const [url, setUrl] = useState("mock://echo");
  const [msg, setMsg] = useState('{"type":"ping"}');
  const [log, setLog] = useState<{ dir: "in" | "out" | "sys"; text: string; at: number }[]>([]);
  const conn = useRef<WsConn | null>(null);
  const [open, setOpen] = useState(false);
  const add = (dir: "in" | "out" | "sys", text: string) => setLog((l) => [...l, { dir, text, at: Date.now() }].slice(-200));
  useEffect(() => () => conn.current?.close(), []);
  const connect = async () => {
    try {
      add("sys", `connecting to ${url}…`);
      conn.current = await openSocket(url, (m) => add("in", m), (why) => (add("sys", why), setOpen(false)));
      setOpen(true);
      add("sys", "connected");
    } catch (e) {
      add("sys", `error: ${(e as Error).message}`);
    }
  };
  return (
    <div className="card mt">
      <div className="api-line">
        <input className="lab-input lab-mono api-url" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="WebSocket URL" disabled={open} />
        {open ? (
          <button type="button" className="btn" onClick={() => conn.current?.close()}>
            {t("apistudio.disconnect")}
          </button>
        ) : (
          <button type="button" className="btn primary" onClick={connect}>
            {t("apistudio.connect")}
          </button>
        )}
      </div>
      <p className="small muted">{t("apistudio.wsHelp")}</p>
      <div className="api-ws-log" role="log">
        {log.map((x, i) => (
          <div key={i} className={`api-ws ${x.dir}`}>
            <span className="muted">{new Date(x.at).toLocaleTimeString()}</span> {x.dir === "in" ? "↓" : x.dir === "out" ? "↑" : "•"} {x.text}
          </div>
        ))}
      </div>
      <form className="api-line" onSubmit={(e) => (e.preventDefault(), conn.current && (conn.current.send(msg), add("out", msg)))}>
        <input className="lab-input lab-mono api-url" value={msg} onChange={(e) => setMsg(e.target.value)} aria-label={t("apistudio.message")} />
        <button className="btn primary" disabled={!open}>
          {t("apistudio.send")}
        </button>
      </form>
    </div>
  );
}

function formatBytes(n: number) {
  return n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
}
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  a.download = name;
  a.click();
}
export function apiDoc(c: Collection | undefined): string {
  if (!c) return "";
  const lines = [`# ${c.name}`, "", `${c.requests.length} endpoints.`, ""];
  for (const r of c.requests) {
    lines.push(`## ${r.name}`, "", "```http", `${r.method} ${r.url}${r.params.filter((p) => p.on).length ? `?${r.params.filter((p) => p.on).map((p) => `${p.key}=${p.value}`).join("&")}` : ""}`, ...r.headers.filter((h) => h.on).map((h) => `${h.key}: ${h.value}`), ...(r.auth.type !== "none" ? [`Authorization: ${r.auth.type === "bearer" ? "Bearer <token>" : r.auth.type === "basic" ? "Basic <credentials>" : `${r.auth.keyName}: <key>`}`] : []), "```", "");
    if (r.bodyType === "graphql") lines.push("```graphql", r.gqlQuery, "```", "");
    else if (r.bodyType !== "none") lines.push(`Body (${r.bodyType}):`, "", "```", r.body, "```", "");
    if (r.doc) lines.push(r.doc, "");
  }
  return lines.join("\n");
}
