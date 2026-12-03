// Ghost Mentor: an AI tutor available on every screen (Ctrl+J). Local (Ollama / llama.cpp
// server / LM Studio) or personal API keys. Text is sent to an online service only after the
// learner agreed once for that service; keys never leave the Rust side.
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useSettings } from "../../core/settings/SettingsContext";
import { GhostMark } from "../../ui/brand/GhostMark";
import { emit } from "../../core/events/bus";
import { channel, invoke, isTauri, errorText } from "../studio/api";
import { ollamaModels, ollamaVersion } from "../aicenter/api";
import {
  DEFAULT_MODELS, PROVIDERS, closeMentor, contextBlock, isLocal, loadConfig, saveConfig, systemPrompt, takePending, useMentor,
  type MentorConfig, type Provider,
} from "./store";
import "./mentor.css";

interface Msg { role: "user" | "assistant"; content: string; error?: boolean }
type ChatEvent = { kind: "text"; text: string } | { kind: "done" } | { kind: "error"; message: string };

const HISTORY = "gc.mentor.history";
const CONSENT = "gc.mentor.consent";
const QUICK = ["explainSimple", "quiz", "task", "review"] as const;

function loadHistory(): Msg[] {
  try {
    const v = JSON.parse(localStorage.getItem(HISTORY) ?? "[]") as Msg[];
    return Array.isArray(v) ? v.filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string").slice(-60) : [];
  } catch {
    return [];
  }
}

export function GhostMentor({ where }: { where: string }) {
  const { t } = useI18n();
  const { settings } = useSettings();
  const m = useMentor();
  const [cfg, setCfg] = useState<MentorConfig>(loadConfig);
  const [msgs, setMsgs] = useState<Msg[]>(loadHistory);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState<number | null>(null);
  const [showCfg, setShowCfg] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [ollamaUp, setOllamaUp] = useState<boolean | null>(null);
  const [hasKey, setHasKey] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [consentFor, setConsentFor] = useState<null | (() => void)>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY, JSON.stringify(msgs.slice(-60)));
    } catch {
      /* storage blocked */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs]);

  useEffect(() => {
    if (!m.open) return;
    saveConfig(cfg);
    if (cfg.provider === "ollama") {
      void ollamaVersion().then((v) => {
        setOllamaUp(!!v);
        if (v) void ollamaModels().then((l) => setModels(l.map((x) => x.name)), () => {});
      });
    } else if (isTauri()) void invoke<boolean>("ai_key_has", { provider: cfg.provider }).then(setHasKey, () => setHasKey(false));
  }, [m.open, cfg]);

  // A question sent from elsewhere (Studio, Code Lab, a failed build).
  useEffect(() => {
    if (!m.open) return;
    const p = takePending();
    if (p && (p.text || p.ctx)) void send(p.text || t("mentor.lookAtThis"), p.ctx ? contextBlock(p.ctx) : undefined);
    window.setTimeout(() => inputRef.current?.focus(), 50);
  }, [m.open, m.pending?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const ready = cfg.provider === "ollama" ? ollamaUp === true : cfg.provider === "compatible" ? !!cfg.baseUrl : hasKey;

  async function send(text: string, attach?: string, consented = false) {
    if (busy || !text.trim()) return;
    if (!isTauri()) return setMsgs((x) => [...x, { role: "assistant", content: t("mentor.desktopOnly"), error: true }]);
    if (!isLocal(cfg) && !consented) {
      const ok = (() => { try { return (JSON.parse(localStorage.getItem(CONSENT) ?? "[]") as string[]).includes(cfg.provider); } catch { return false; } })();
      if (!ok) return setConsentFor(() => () => void send(text, attach, true));
    }
    const userMsg: Msg = { role: "user", content: attach ? `${text}\n\n${attach}` : text };
    const history = [...msgs.filter((x) => !x.error).slice(-16), userMsg];
    setMsgs((x) => [...x, userMsg, { role: "assistant", content: "" }]);
    setInput("");
    emit("ai.start", text.slice(0, 80));
    const ch = await channel<ChatEvent>((ev) => {
      if (ev.kind === "text") setMsgs((x) => { const c = [...x]; c[c.length - 1] = { ...c[c.length - 1], content: c[c.length - 1].content + ev.text }; return c; });
      else {
        setBusy(null);
        if (ev.kind === "error") {
          setMsgs((x) => { const c = [...x]; c[c.length - 1] = { role: "assistant", content: ev.message, error: true }; return c; });
          emit("ai.error", ev.message.slice(0, 120));
        } else emit("ai.done", text.slice(0, 80));
      }
    });
    try {
      const id = await invoke<number>("ai_chat", {
        req: { provider: cfg.provider, model: cfg.model, baseUrl: cfg.baseUrl || null, temperature: cfg.mode === "teacher" ? 0.5 : 0.3, messages: [{ role: "system", content: systemPrompt(cfg, settings.uiLocale, where) }, ...history] },
        onEvent: ch,
      });
      setBusy(id);
    } catch (e) {
      setMsgs((x) => { const c = [...x]; c[c.length - 1] = { role: "assistant", content: errorText(e), error: true }; return c; });
    }
  }

  if (!m.open) return null;
  return (
    <aside className="mentor" aria-label={t("mentor.title")}>
      <header className="mentor-head">
        <GhostMark size={26} />
        <div className="mentor-title">
          <b>{t("mentor.title")}</b>
          <span className="small muted">{t(`mentor.provider.${cfg.provider}`)} · {cfg.model} · {t(`mentor.mode.${cfg.mode}`)}</span>
        </div>
        <button type="button" className="icon-btn" aria-pressed={showCfg} title={t("mentor.settings")} onClick={() => setShowCfg((s) => !s)}>⚙</button>
        <button type="button" className="icon-btn" title={t("mentor.clear")} onClick={() => setMsgs([])}>⌫</button>
        <button type="button" className="icon-btn" aria-label={t("common.close")} onClick={closeMentor}>×</button>
      </header>

      {showCfg && (
        <div className="mentor-cfg">
          <label className="field"><span>{t("mentor.providerLabel")}</span>
            <select value={cfg.provider} onChange={(e) => { const p = e.target.value as Provider; setCfg({ ...cfg, provider: p, model: DEFAULT_MODELS[p] }); }}>
              {PROVIDERS.map((p) => <option key={p} value={p}>{t(`mentor.provider.${p}`)}</option>)}
            </select>
          </label>
          <label className="field"><span>{t("mentor.model")}</span>
            {cfg.provider === "ollama" && models.length ? (
              <select value={cfg.model} onChange={(e) => setCfg({ ...cfg, model: e.target.value })}>
                {!models.includes(cfg.model) && <option value={cfg.model}>{cfg.model}</option>}
                {models.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            ) : (
              <input value={cfg.model} onChange={(e) => setCfg({ ...cfg, model: e.target.value.trim() })} />
            )}
          </label>
          {(cfg.provider === "compatible" || cfg.provider === "openai") && (
            <label className="field"><span>{t("mentor.baseUrl")}</span>
              <input value={cfg.baseUrl} placeholder={cfg.provider === "compatible" ? "http://127.0.0.1:8080/v1" : "https://api.openai.com/v1"} onChange={(e) => setCfg({ ...cfg, baseUrl: e.target.value.trim() })} />
            </label>
          )}
          {cfg.provider !== "ollama" && (
            <div className="field">
              <span>{t("mentor.apiKey")} {hasKey ? `· ${t("mentor.keySaved")}` : ""}</span>
              <div className="row" style={{ gap: 6 }}>
                <input type="password" autoComplete="off" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} placeholder={hasKey ? "••••••••" : "sk-…"} />
                <button type="button" className="btn small" disabled={!keyInput} onClick={() => void invoke("ai_key_set", { provider: cfg.provider, key: keyInput }).then(() => (setKeyInput(""), setHasKey(true)), (e) => alert(errorText(e)))}>{t("mentor.saveKey")}</button>
                {hasKey && <button type="button" className="btn small" onClick={() => void invoke("ai_key_delete", { provider: cfg.provider }).then(() => setHasKey(false))}>{t("mentor.deleteKey")}</button>}
              </div>
              <span className="small muted">{t("mentor.keyNote")}</span>
            </div>
          )}
          <div className="field"><span>{t("mentor.modeLabel")}</span>
            <div className="row" style={{ gap: 6 }}>
              {(["teacher", "helper"] as const).map((x) => <button key={x} type="button" className="btn small" aria-pressed={cfg.mode === x} onClick={() => setCfg({ ...cfg, mode: x })}>{t(`mentor.mode.${x}`)}</button>)}
            </div>
            <span className="small muted">{t(`mentor.mode.${cfg.mode}.desc`)}</span>
          </div>
        </div>
      )}

      {!ready && !showCfg && (
        <div className="mentor-setup small">
          {cfg.provider === "ollama" ? (
            <>
              <p>{ollamaUp === null ? t("common.loading") : t("mentor.noOllama")}</p>
              {ollamaUp === false && <p className="muted">{t("mentor.noOllamaHow")}</p>}
            </>
          ) : (
            <p>{t("mentor.needKey")}</p>
          )}
          <button type="button" className="btn small" onClick={() => setShowCfg(true)}>{t("mentor.settings")}</button>
        </div>
      )}

      <div className="mentor-list" ref={listRef} aria-live="polite">
        {msgs.length === 0 && (
          <div className="mentor-empty">
            <p>{t("mentor.hello")}</p>
            <div className="mentor-quick">
              {QUICK.map((q) => <button key={q} type="button" className="aic-chip" disabled={!ready || !!busy} onClick={() => void send(t(`mentor.quick.${q}`))}>{t(`mentor.quick.${q}`)}</button>)}
            </div>
          </div>
        )}
        {msgs.map((x, i) => (
          <div key={i} className={`mentor-msg ${x.role}${x.error ? " error" : ""}`}>
            {x.role === "assistant" ? <Markdown text={x.content || "…"} /> : <p>{x.content.length > 600 ? `${x.content.slice(0, 600)}…` : x.content}</p>}
          </div>
        ))}
      </div>

      <form className="mentor-input" onSubmit={(e) => (e.preventDefault(), void send(input))}>
        <textarea ref={inputRef} rows={2} value={input} placeholder={t("mentor.placeholder")} aria-label={t("mentor.placeholder")}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }} />
        {busy ? (
          <button type="button" className="btn small" onClick={() => { void invoke("ai_chat_cancel", { id: busy }); setBusy(null); }}>{t("common.cancel")}</button>
        ) : (
          <button type="submit" className="btn primary small" disabled={!input.trim() || !ready}>{t("mentor.send")}</button>
        )}
      </form>

      {consentFor && (
        <div className="mentor-consent" role="alertdialog" aria-labelledby="mc-t">
          <p id="mc-t"><b>{t("mentor.consentTitle", { name: t(`mentor.provider.${cfg.provider}`) })}</b></p>
          <p className="small">{t("mentor.consentBody")}</p>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn primary small" onClick={() => {
              try { const v = JSON.parse(localStorage.getItem(CONSENT) ?? "[]") as string[]; localStorage.setItem(CONSENT, JSON.stringify([...new Set([...v, cfg.provider])])); } catch { /* blocked */ }
              const f = consentFor; setConsentFor(null); f();
            }}>{t("mentor.consentYes")}</button>
            <button type="button" className="btn small" onClick={() => setConsentFor(null)}>{t("common.cancel")}</button>
          </div>
        </div>
      )}
    </aside>
  );
}

/** Minimal, safe Markdown: fenced code, inline code, bold, lists, paragraphs (no HTML injection). */
export function Markdown({ text }: { text: string }) {
  const { t } = useI18n();
  const blocks = useMemo(() => text.split(/```/), [text]);
  return (
    <div className="md">
      {blocks.map((b, i) => {
        if (i % 2 === 1) {
          const nl = b.indexOf("\n");
          const lang = nl > 0 ? b.slice(0, nl).trim() : "";
          const code = nl > 0 ? b.slice(nl + 1) : b;
          return (
            <div key={i} className="md-code">
              <div className="md-code-bar"><span>{lang}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(code.replace(/\n$/, ""))}>{t("mentor.copy")}</button></div>
              <pre><code>{code.replace(/\n$/, "")}</code></pre>
            </div>
          );
        }
        return b.split(/\n{2,}/).filter((p) => p.trim()).map((p, j) => {
          const lines = p.split("\n");
          const list = lines.every((l) => /^\s*([-*]|\d+\.)\s/.test(l));
          return list ? <ul key={`${i}-${j}`}>{lines.map((l, k) => <li key={k}>{inline(l.replace(/^\s*([-*]|\d+\.)\s/, ""))}</li>)}</ul> : <p key={`${i}-${j}`}>{lines.map((l, k) => <span key={k}>{inline(l.replace(/^#{1,6}\s/, ""))}{k < lines.length - 1 && <br />}</span>)}</p>;
        });
      })}
    </div>
  );
}

function inline(s: string) {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") ? <code key={i}>{part.slice(1, -1)}</code> : part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : part,
  );
}
