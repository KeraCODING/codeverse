import { useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { PlayerBar } from "../../ui/player/PlayerBar";
import { useStepPlayer } from "../../ui/player/useStepPlayer";
import { cascade, LOOP_PROBE, parseCss, replayLoop, tokenizeHtml, type CssRule, type LoopEvent } from "./engine";
import "./browser.css";

const STAGES = ["html", "dom", "css", "cssom", "render", "layout", "paint", "composite", "js", "loop"] as const;
type Stage = (typeof STAGES)[number];

const START_HTML = `<header class="top">
  <h1 id="title">Salam, brauzer!</h1>
</header>
<main>
  <p class="lead">Bu mətn <b>render ağacına</b> düşür.</p>
  <p class="hidden">Bu isə yox: display: none.</p>
  <button id="btn">Klikləyin</button>
  <div class="card">Kart (öz təbəqəsi var)</div>
</main>`;
const START_CSS = `body { font-family: sans-serif; margin: 16px; }
.top { background: #22324a; color: white; padding: 8px 14px; }
#title { font-size: 22px; margin: 0; }
p { color: #333; }
.lead { color: #0a6; font-weight: bold; }
.hidden { display: none; }
.card { margin-top: 12px; padding: 12px; border: 2px solid #6fb3ff; transform: rotate(-2deg); }
button { padding: 6px 12px; }`;
const START_JS = `console.log("1: skript başladı");
setTimeout(() => console.log("4: setTimeout (makrotapşırıq)"), 0);
Promise.resolve().then(() => console.log("3: promise.then (mikrotapşırıq)"));
document.getElementById("title").textContent = "DOM JS ilə dəyişdi";
console.log("2: skript bitdi");`;

interface Box {
  tag: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: string;
  border: string;
  color: string;
  layer: string | null;
  depth: number;
  text: string;
}

export default function BrowserPage() {
  const { t } = useI18n();
  useActivity("browser", "main", t("module.browser.title"), "#/browser");
  const [html, setHtml] = useState(START_HTML);
  const [css, setCss] = useState(START_CSS);
  const [js, setJs] = useState(START_JS);
  const [stage, setStage] = useState<Stage>("html");
  const [runKey, setRunKey] = useState(0);

  const tokens = useMemo(() => tokenizeHtml(html), [html]);
  const doc = useMemo(() => new DOMParser().parseFromString(`<!doctype html><html><head><style>${css}</style></head><body>${html}</body></html>`, "text/html"), [html, css]);
  const cssParsed = useMemo(() => parseCss(css), [css]);

  return (
    <section className="page br" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.browser.title")}</h1>
        <p className="muted">{t("browser.intro")}</p>
      </header>
      <div className="lab-grid-3">
        <label className="br-ed">
          <span className="lab-section-title">HTML</span>
          <textarea className="lab-textarea" value={html} onChange={(e) => setHtml(e.target.value)} spellCheck={false} rows={11} />
        </label>
        <label className="br-ed">
          <span className="lab-section-title">CSS</span>
          <textarea className="lab-textarea" value={css} onChange={(e) => setCss(e.target.value)} spellCheck={false} rows={11} />
        </label>
        <label className="br-ed">
          <span className="lab-section-title">JavaScript</span>
          <textarea className="lab-textarea" value={js} onChange={(e) => setJs(e.target.value)} spellCheck={false} rows={11} />
        </label>
      </div>
      <nav className="br-stages mt" aria-label={t("browser.pipeline")}>
        {STAGES.map((s, i) => (
          <button key={s} type="button" className={`br-stage${stage === s ? " on" : ""}`} aria-current={stage === s} onClick={() => setStage(s)}>
            <span className="cp-num">{i + 1}</span> {t(`browser.stage.${s}`)}
          </button>
        ))}
      </nav>
      <div className="card mt">
        <h2>{t(`browser.stage.${stage}`)}</h2>
        <p className="lab-explain">{t(`browser.explain.${stage}`)}</p>
        <div className="mt">
          {stage === "html" && <HtmlTokens tokens={tokens} />}
          {stage === "dom" && <DomTree root={doc.documentElement} />}
          {stage === "css" && <CssRules rules={cssParsed.rules} errors={cssParsed.errors} />}
          {stage === "cssom" && <Cssom rules={cssParsed.rules} />}
          {stage === "render" && <RenderTree doc={doc} rules={cssParsed.rules} />}
          {(stage === "layout" || stage === "paint" || stage === "composite") && <LayoutStages html={html} css={css} stage={stage} />}
          {stage === "js" && <ScriptRun key={runKey} html={html} css={css} js={js} onRerun={() => setRunKey((k) => k + 1)} mode="page" />}
          {stage === "loop" && <ScriptRun key={`l${runKey}`} html={html} css={css} js={js} onRerun={() => setRunKey((k) => k + 1)} mode="loop" />}
        </div>
      </div>
    </section>
  );
}

function HtmlTokens({ tokens }: { tokens: ReturnType<typeof tokenizeHtml> }) {
  return (
    <div className="cp-tokens">
      {tokens.map((tk, i) => (
        <span key={i} className={`cp-tok br-${tk.kind}`}>
          <b>{tk.kind === "text" ? `"${tk.text}"` : tk.text.length > 34 ? `${tk.text.slice(0, 31)}…>` : tk.text}</b>
          <small>{tk.kind}</small>
        </span>
      ))}
    </div>
  );
}

function DomTree({ root }: { root: Element }) {
  const render = (n: Node, depth: number): ReactElement | null => {
    if (n.nodeType === Node.TEXT_NODE) {
      const txt = (n.textContent ?? "").trim();
      return txt ? (
        <li key={Math.random()} className="br-text">
          #text "{txt.length > 40 ? `${txt.slice(0, 37)}…` : txt}"
        </li>
      ) : null;
    }
    if (n.nodeType !== Node.ELEMENT_NODE) return null;
    const el = n as Element;
    const attrs = [...el.attributes].map((a) => `${a.name}="${a.value}"`).join(" ");
    return (
      <li key={Math.random()}>
        <details open={depth < 5}>
          <summary>
            <span className="br-tag">&lt;{el.tagName.toLowerCase()}</span>
            {attrs && <span className="br-attr"> {attrs}</span>}
            <span className="br-tag">&gt;</span>
          </summary>
          <ul>{[...el.childNodes].map((c) => render(c, depth + 1))}</ul>
        </details>
      </li>
    );
  };
  return <ul className="br-dom">{render(root, 0)}</ul>;
}

function CssRules({ rules, errors }: { rules: CssRule[]; errors: string[] }) {
  const { t } = useI18n();
  return (
    <>
      {errors.map((e) => (
        <p key={e} className="lab-pill bad">
          ⚠ {e}
        </p>
      ))}
      <table className="lab-table">
        <thead>
          <tr>
            <th>#</th>
            <th>{t("browser.selector")}</th>
            <th>{t("browser.specificity")}</th>
            <th>{t("browser.declarations")}</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.order}>
              <td>{r.order + 1}</td>
              <td>
                <code>{r.selector}</code>
                {r.media && <div className="small muted">@media {r.media}</div>}
              </td>
              <td className="lab-mono">({r.specificity.join(", ")})</td>
              <td className="lab-mono small">{r.decls.map((d) => `${d.prop}: ${d.value}${d.important ? " !important" : ""}`).join("; ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Cssom({ rules }: { rules: CssRule[] }) {
  return (
    <ul className="br-dom">
      <li>
        <b>CSSStyleSheet</b>
        <ul>
          {rules.map((r) => (
            <li key={r.order}>
              <details>
                <summary>
                  CSSStyleRule <code>{r.selector}</code>
                </summary>
                <ul>
                  {r.decls.map((d, i) => (
                    <li key={i} className="lab-mono small">
                      {d.prop}: {d.value}
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </li>
    </ul>
  );
}

const NON_VISUAL = new Set(["head", "script", "style", "meta", "link", "title", "template", "noscript"]);

function RenderTree({ doc, rules }: { doc: Document; rules: CssRule[] }) {
  const { t } = useI18n();
  const rows: { depth: number; tag: string; kept: boolean; why: string; styles: Record<string, { value: string; from: string }> }[] = [];
  const walk = (el: Element, depth: number, parentHidden: boolean) => {
    const tag = el.tagName.toLowerCase();
    const matched = rules.filter((r) => {
      try {
        return !r.media && el.matches(r.selector);
      } catch {
        return false;
      }
    });
    const styles = cascade(matched);
    const hidden = NON_VISUAL.has(tag) || styles.display?.value === "none";
    const why = NON_VISUAL.has(tag) ? t("browser.nonVisual") : styles.display?.value === "none" ? `display: none (${styles.display.from})` : parentHidden ? t("browser.parentHidden") : "";
    rows.push({ depth, tag, kept: !hidden && !parentHidden, why, styles });
    for (const c of el.children) walk(c, depth + 1, hidden || parentHidden);
  };
  walk(doc.documentElement, 0, false);
  return (
    <table className="lab-table br-render">
      <thead>
        <tr>
          <th>{t("browser.element")}</th>
          <th>{t("browser.inRenderTree")}</th>
          <th>{t("browser.computed")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={r.kept ? "" : "br-dropped"}>
            <td style={{ paddingLeft: 8 + r.depth * 16 }}>
              <code>&lt;{r.tag}&gt;</code>
            </td>
            <td>{r.kept ? <span className="lab-pill ok">✓</span> : <span className="lab-pill bad">✕ {r.why}</span>}</td>
            <td className="small lab-mono">
              {Object.entries(r.styles)
                .map(([k, v]) => `${k}: ${v.value}`)
                .join("; ") || "—"}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Real layout: the page is laid out in a script-free iframe and every box is measured. */
function LayoutStages({ html, css, stage }: { html: string; css: string; stage: "layout" | "paint" | "composite" }) {
  const { t } = useI18n();
  const frame = useRef<HTMLIFrameElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [size, setSize] = useState({ w: 600, h: 400 });
  const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${html.replace(/<script[\s\S]*?<\/script>/gi, "")}</body></html>`;
  useEffect(() => {
    const f = frame.current;
    if (!f) return;
    const measure = () => {
      const d = f.contentDocument;
      if (!d?.body) return;
      const out: Box[] = [];
      const walk = (el: Element, depth: number) => {
        const r = el.getBoundingClientRect();
        const cs = d.defaultView!.getComputedStyle(el);
        if (cs.display !== "none" && r.width > 0 && r.height > 0) {
          const reasons: string[] = [];
          if (cs.transform !== "none") reasons.push("transform");
          if (Number(cs.opacity) < 1) reasons.push("opacity");
          if (cs.position === "fixed") reasons.push("position: fixed");
          if (cs.willChange !== "auto") reasons.push(`will-change: ${cs.willChange}`);
          if (["VIDEO", "CANVAS", "IFRAME"].includes(el.tagName)) reasons.push(el.tagName.toLowerCase());
          const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent?.trim()).join(" ").trim();
          out.push({
            tag: el.tagName.toLowerCase(),
            label: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${el.classList.length ? `.${[...el.classList].join(".")}` : ""}`,
            x: Math.round(r.left),
            y: Math.round(r.top),
            w: Math.round(r.width),
            h: Math.round(r.height),
            bg: cs.backgroundColor,
            border: cs.borderTopWidth !== "0px" ? `${cs.borderTopWidth} ${cs.borderTopColor}` : "",
            color: cs.color,
            layer: reasons.length ? reasons.join(", ") : null,
            depth,
            text: own.length > 30 ? `${own.slice(0, 27)}…` : own,
          });
        }
        for (const c of el.children) walk(c, depth + 1);
      };
      walk(d.body, 0);
      setBoxes(out);
      setSize({ w: Math.max(400, d.documentElement.scrollWidth), h: Math.max(200, d.documentElement.scrollHeight) });
    };
    f.addEventListener("load", measure);
    measure();
    return () => f.removeEventListener("load", measure);
  }, [srcDoc]);

  const layers = boxes.filter((b) => b.layer);
  return (
    <div className="lab-grid">
      <div>
        {/* allow-same-origin WITHOUT allow-scripts: scripts never run here, but we can measure boxes */}
        <iframe ref={frame} className="br-measure" sandbox="allow-same-origin" srcDoc={srcDoc} title={t("browser.layoutFrame")} style={{ height: Math.min(size.h, 420) }} />
        {stage === "layout" && (
          <svg className="br-boxes" viewBox={`0 0 ${size.w} ${size.h}`} role="img" aria-label={t("browser.stage.layout")}>
            {boxes.map((b, i) => (
              <g key={i}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} className={`br-box d${b.depth % 4}`} />
                <text x={b.x + 3} y={b.y + 11} className="br-box-label">
                  {b.label} {b.w}×{b.h}
                </text>
              </g>
            ))}
          </svg>
        )}
        {stage === "composite" && (
          <div className="br-layers holo">
            <div className="br-layer" style={{ transform: "translateZ(0)" }}>
              #document (root layer)
            </div>
            {layers.map((b, i) => (
              <div key={i} className="br-layer up" style={{ marginLeft: 20 * (i + 1) }}>
                {b.label} — {b.layer}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="lab-scroll">
        {stage === "layout" && (
          <table className="lab-table">
            <thead>
              <tr>
                <th>{t("browser.element")}</th>
                <th>x, y</th>
                <th>w × h</th>
              </tr>
            </thead>
            <tbody>
              {boxes.map((b, i) => (
                <tr key={i}>
                  <td style={{ paddingLeft: 6 + b.depth * 10 }}>
                    <code>{b.label}</code>
                  </td>
                  <td className="lab-mono">
                    {b.x}, {b.y}
                  </td>
                  <td className="lab-mono">
                    {b.w} × {b.h}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {stage === "paint" && (
          <ol className="br-paint lab-mono small">
            {boxes.flatMap((b, i) => {
              const ops: string[] = [];
              if (b.bg && b.bg !== "rgba(0, 0, 0, 0)") ops.push(`fillRect(${b.x}, ${b.y}, ${b.w}, ${b.h}, ${b.bg})`);
              if (b.border) ops.push(`strokeRect(${b.x}, ${b.y}, ${b.w}, ${b.h}, ${b.border})`);
              if (b.text) ops.push(`fillText("${b.text}", ${b.x}, ${b.y}, ${b.color})`);
              return ops.map((o, j) => (
                <li key={`${i}-${j}`}>
                  <span className="muted">{b.label}</span> {o}
                </li>
              ));
            })}
          </ol>
        )}
        {stage === "composite" && (
          <p className="small">
            {t("browser.layerCount", { n: layers.length + 1 })}
            <br />
            {t("browser.layerTip")}
          </p>
        )}
      </div>
    </div>
  );
}

/** Runs the page's JavaScript in a sandbox (scripts allowed, no same-origin) and records the event loop. */
function ScriptRun({ html, css, js, mode, onRerun }: { html: string; css: string; js: string; mode: "page" | "loop"; onRerun: () => void }) {
  const { t } = useI18n();
  const frame = useRef<HTMLIFrameElement>(null);
  const [events, setEvents] = useState<LoopEvent[]>([]);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !e.data || !(e.data as { __loop?: boolean }).__loop) return;
      setEvents((list) => (list.length > 400 ? list : [...list, e.data as LoopEvent]));
    };
    addEventListener("message", on);
    return () => removeEventListener("message", on);
  }, []);
  const safeJs = js.replace(/<\/script/gi, "<\\/script");
  const srcDoc = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style>${LOOP_PROBE}</head><body>${html}<script>try{\n${safeJs}\n} finally { parent.postMessage({ __loop: true, t: "end-sync" }, "*"); }<\/script></body></html>`;
  const frames = useMemo(() => replayLoop(events), [events]);
  const p = useStepPlayer(frames.length, 900);
  const f = frames[p.index];
  const logs = events.filter((e) => e.t === "log");
  return (
    <div className="lab-grid">
      <div>
        <iframe ref={frame} className="br-live" sandbox="allow-scripts" srcDoc={srcDoc} title={t("browser.liveFrame")} />
        <button type="button" className="btn mt" onClick={onRerun}>
          ↺ {t("browser.rerun")}
        </button>
      </div>
      {mode === "page" ? (
        <div className="console">
          <div className="console-head small">Console</div>
          <pre>{logs.map((l) => (l.level === "error" ? `✕ ${l.text}` : l.text)).join("\n") || "—"}</pre>
        </div>
      ) : (
        <div>
          {f && (
            <>
              <div className="br-loop">
                <div className="br-q">
                  <div className="small muted">Call stack</div>
                  {f.stack.map((s, i) => (
                    <div key={i} className="br-q-item on">
                      {s}
                    </div>
                  ))}
                </div>
                <div className="br-q">
                  <div className="small muted">Microtask queue</div>
                  {f.micro.map((s) => (
                    <div key={s.id} className="br-q-item micro">
                      {s.label}
                    </div>
                  ))}
                </div>
                <div className="br-q">
                  <div className="small muted">Task (macrotask) queue</div>
                  {f.macro.map((s) => (
                    <div key={s.id} className="br-q-item macro">
                      {s.label}
                    </div>
                  ))}
                  {f.raf.map((s) => (
                    <div key={s.id} className="br-q-item raf">
                      {s.label}
                    </div>
                  ))}
                </div>
              </div>
              <p className="lab-explain">{t(`browser.loop.${f.note}`)}</p>
              <div className="console">
                <div className="console-head small">Console</div>
                <pre>{f.console.join("\n") || "—"}</pre>
              </div>
            </>
          )}
          <PlayerBar p={p} />
        </div>
      )}
    </div>
  );
}
