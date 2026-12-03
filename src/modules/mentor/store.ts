// Ghost Mentor state: open/closed, the pending question and its context, provider config.
import { useSyncExternalStore } from "react";

export interface MentorContext { title: string; language: string; code: string; extra?: string }
export type Provider = "ollama" | "openai" | "anthropic" | "gemini" | "compatible";
export interface MentorConfig { provider: Provider; model: string; baseUrl: string; mode: "teacher" | "helper" }

const CFG = "gc.mentor.config";
export const DEFAULT_MODELS: Record<Provider, string> = {
  ollama: "qwen2.5-coder:1.5b", openai: "gpt-4o-mini", anthropic: "claude-haiku-4-5", gemini: "gemini-2.0-flash", compatible: "local-model",
};
export const PROVIDERS: Provider[] = ["ollama", "compatible", "openai", "anthropic", "gemini"];
/** Local providers keep everything on this computer; the others send text to an online service. */
export const isLocal = (c: MentorConfig) =>
  c.provider === "ollama" || (c.provider === "compatible" && /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?\//.test(`${c.baseUrl}/`));

export function loadConfig(): MentorConfig {
  try {
    const v = JSON.parse(localStorage.getItem(CFG) ?? "{}") as Partial<MentorConfig>;
    const provider = PROVIDERS.includes(v.provider as Provider) ? (v.provider as Provider) : "ollama";
    return { provider, model: typeof v.model === "string" && v.model ? v.model : DEFAULT_MODELS[provider], baseUrl: typeof v.baseUrl === "string" ? v.baseUrl : "", mode: v.mode === "helper" ? "helper" : "teacher" };
  } catch {
    return { provider: "ollama", model: DEFAULT_MODELS.ollama, baseUrl: "", mode: "teacher" };
  }
}
export function saveConfig(c: MentorConfig) {
  try {
    localStorage.setItem(CFG, JSON.stringify(c));
  } catch {
    /* storage blocked */
  }
}

let state: { open: boolean; pending: { text: string; ctx?: MentorContext; nonce: number } | null } = { open: false, pending: null };
const subs = new Set<() => void>();
const set = (s: typeof state) => ((state = s), subs.forEach((f) => f()));

/** Opens the Mentor; with a question it is asked right away, with the attached context. */
export function askMentor(text: string, ctx?: MentorContext) {
  set({ open: true, pending: text || ctx ? { text, ctx, nonce: Date.now() } : null });
}
export const toggleMentor = () => set({ ...state, open: !state.open });
export const closeMentor = () => set({ ...state, open: false });
export const takePending = () => {
  const p = state.pending;
  state = { ...state, pending: null };
  return p;
};
export function useMentor() {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state, () => state);
}

/** System prompt: teaching style, language and what the learner is looking at. */
export function systemPrompt(cfg: MentorConfig, uiLang: string, where: string): string {
  const lang = ({ az: "Azerbaijani", en: "English", tr: "Turkish", ru: "Russian" } as Record<string, string>)[uiLang] ?? "English";
  const base = `You are Ghost Mentor, the programming tutor inside GhostCoder, an offline learning and development app. Answer in ${lang}, keep technical terms natural. Use Markdown with fenced code blocks and the right language tag. The learner is currently in: ${where}.`;
  return cfg.mode === "teacher"
    ? `${base} You are in TEACHER mode: help the learner think. First explain the concept or point to the cause, give a hint or a guiding question, and show a small example that is not the full solution. Give the complete solution only if they explicitly ask for it. Be encouraging and concise.`
    : `${base} You are in HELPER mode: give direct, correct, complete answers and working code, then a short explanation.`;
}

export function contextBlock(ctx: MentorContext): string {
  const code = ctx.code.length > 12000 ? `${ctx.code.slice(0, 12000)}\n…(truncated)` : ctx.code;
  return `${ctx.title ? `File/topic: ${ctx.title}\n` : ""}${code ? `\`\`\`${ctx.language === "text" ? "" : ctx.language}\n${code}\n\`\`\`\n` : ""}${ctx.extra ? `Problems / output:\n${ctx.extra}\n` : ""}`;
}
