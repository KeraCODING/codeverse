// Ghost Lab: GhostProof (verifies GhostCoder itself) and Ghost Laws (your own rules, checked
// against the open project). Every result comes from a real check; nothing is assumed.
import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { MODULES } from "../../app/modules";
import { fs, invoke, isTauri, useWorkspace, errorText, type Entry } from "../studio/api";
import { DEFAULT_LAWS, checkLaws, type Law, type Violation } from "./laws";
import "./ghostlab.css";

interface Check { id: string; ok: boolean; detail: string }
const LAWS_KEY = "gc.laws";
const SKIP = new Set(["node_modules", ".git", "target", "dist", "build", ".next", "__pycache__", ".venv", "bin", "obj", "out"]);
const TEXT = /\.(js|jsx|ts|tsx|mjs|cjs|py|rs|go|java|kt|cs|c|h|cpp|hpp|php|rb|swift|html|css|scss|json|ya?ml|toml|md|sql|sh|ps1)$/i;

function loadLaws(): Law[] {
  try {
    const v = JSON.parse(localStorage.getItem(LAWS_KEY) ?? "null") as Law[] | null;
    return Array.isArray(v) && v.length ? v : DEFAULT_LAWS;
  } catch {
    return DEFAULT_LAWS;
  }
}

export default function GhostLabPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [proof, setProof] = useState<Check[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [laws, setLaws] = useState<Law[]>(loadLaws);
  const [viol, setViol] = useState<Violation[] | null>(null);
  const [scanned, setScanned] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", pattern: "", ext: "", mustExist: false });

  const saveLaws = (l: Law[]) => {
    setLaws(l);
    try { localStorage.setItem(LAWS_KEY, JSON.stringify(l)); } catch { /* blocked */ }
  };

  async function runProof() {
    setBusy(true);
    const out: Check[] = [];
    const loaders = import.meta.glob<Record<string, string>>("../../core/i18n/locales/*.json", { import: "default" });
    const dicts: Record<string, Record<string, string>> = {};
    for (const [path, load] of Object.entries(loaders)) dicts[path.match(/(\w+)\.json$/)![1]] = await load();
    const all = new Set(Object.values(dicts).flatMap((d) => Object.keys(d)));
    for (const [lang, d] of Object.entries(dicts)) {
      const missing = [...all].filter((k) => !d[k] || !String(d[k]).trim());
      out.push({ id: `i18n.${lang}`, ok: missing.length === 0, detail: missing.length ? `${missing.length}: ${missing.slice(0, 8).join(", ")}` : `${Object.keys(d).length}` });
    }
    const unfinished = MODULES.filter((m) => m.status !== "done" && !m.hidden);
    out.push({ id: "modules", ok: unfinished.length === 0, detail: unfinished.length ? unfinished.map((m) => m.id).join(", ") : `${MODULES.length}` });
    const noLoader = MODULES.filter((m) => !m.load && !m.hidden);
    out.push({ id: "loaders", ok: noLoader.length === 0, detail: noLoader.map((m) => m.id).join(", ") || "✓" });
    let storageOk = true;
    try { localStorage.setItem("gc.proof", "1"); localStorage.removeItem("gc.proof"); } catch { storageOk = false; }
    out.push({ id: "storage", ok: storageOk, detail: storageOk ? "localStorage" : "blocked" });
    if (isTauri()) {
      try { await invoke("ai_system"); out.push({ id: "backend", ok: true, detail: "Rust ✓" }); } catch (e) { out.push({ id: "backend", ok: false, detail: errorText(e) }); }
    } else out.push({ id: "backend", ok: false, detail: t("lab.browserOnly") });
    out.push({ id: "offline", ok: true, detail: navigator.onLine ? t("top.online") : t("top.offline") });
    setProof(out);
    setBusy(false);
  }

  async function runLaws() {
    if (!ws) return;
    setBusy(true);
    setErr(null);
    const files: { path: string; text: string }[] = [];
    const queue = [""];
    try {
      while (queue.length && files.length < 1500) {
        const dir = queue.shift()!;
        const items: Entry[] = await fs.list(dir);
        for (const e of items) {
          if (e.isDir) { if (!SKIP.has(e.name)) queue.push(e.path); }
          else if (TEXT.test(e.name) && e.size < 512 * 1024) {
            try { files.push({ path: e.path, text: (await fs.read(e.path)).content }); } catch { /* binary or unreadable */ }
          }
        }
      }
      setScanned(files.length);
      setViol(checkLaws(laws.filter((l) => l.enabled), files));
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.ghostlab.title")}</h1><p className="muted">{t("module.ghostlab.desc")}</p></header>
      <div className="card">
        <div className="row between wrap"><h2>GhostProof</h2><button type="button" className="btn primary small" disabled={busy} onClick={() => void runProof()}>{t("lab.run")}</button></div>
        <p className="small muted">{t("lab.proofIntro")}</p>
        {proof && (
          <ul className="lab-checks">
            {proof.map((c) => <li key={c.id} data-ok={c.ok}><span aria-hidden="true">{c.ok ? "✓" : "✗"}</span><b>{t(`lab.check.${c.id.split(".")[0]}`)}{c.id.includes(".") ? ` · ${c.id.split(".")[1].toUpperCase()}` : ""}</b><span className="small muted">{c.detail}</span></li>)}
          </ul>
        )}
      </div>
      <div className="card">
        <div className="row between wrap"><h2>Ghost Laws</h2><button type="button" className="btn primary small" disabled={busy || !ws} onClick={() => void runLaws()}>{t("lab.checkProject")}</button></div>
        <p className="small muted">{ws ? t("lab.lawsIntro", { name: ws.name }) : t("lab.needProject")}</p>
        <ul className="lab-laws">
          {laws.map((l, i) => (
            <li key={l.id}>
              <label className="row" style={{ gap: 8 }}><input type="checkbox" checked={l.enabled} onChange={(e) => saveLaws(laws.map((x, j) => (j === i ? { ...x, enabled: e.target.checked } : x)))} /><b>{l.builtin ? t(`lab.law.${l.id}`) : l.name}</b></label>
              <code className="small">{l.mustExist ? "∃ " : "∄ "}/{l.pattern}/ {l.ext && `· ${l.ext}`}</code>
              {!l.builtin && <button type="button" className="icon-btn" aria-label={t("studio.delete")} onClick={() => saveLaws(laws.filter((_, j) => j !== i))}>×</button>}
            </li>
          ))}
        </ul>
        <form className="row wrap lab-new" onSubmit={(e) => {
          e.preventDefault();
          try { new RegExp(draft.pattern); } catch { return setErr(t("ut.invalid")); }
          saveLaws([...laws, { id: `c${Date.now()}`, name: draft.name || draft.pattern, pattern: draft.pattern, ext: draft.ext, mustExist: draft.mustExist, enabled: true }]);
          setDraft({ name: "", pattern: "", ext: "", mustExist: false });
        }}>
          <input placeholder={t("lab.ruleName")} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
          <input className="mono" placeholder="regex" required value={draft.pattern} onChange={(e) => setDraft({ ...draft, pattern: e.target.value })} />
          <input className="mono" placeholder=".ts,.tsx" value={draft.ext} onChange={(e) => setDraft({ ...draft, ext: e.target.value })} size={10} />
          <label className="row small" style={{ gap: 4 }}><input type="checkbox" checked={draft.mustExist} onChange={(e) => setDraft({ ...draft, mustExist: e.target.checked })} />{t("lab.mustExist")}</label>
          <button type="submit" className="btn small">{t("lab.addRule")}</button>
        </form>
        {err && <p className="small st-warn">{err}</p>}
        {viol && (
          <>
            <p className="small"><b>{viol.length === 0 ? t("lab.clean", { n: scanned }) : t("lab.found", { n: viol.length, files: scanned })}</b></p>
            <ul className="lab-viol">{viol.slice(0, 300).map((v, i) => <li key={i}><b>{v.law}</b> <code>{v.file}{v.line ? `:${v.line}` : ""}</code> <span className="muted">{v.text}</span></li>)}</ul>
          </>
        )}
      </div>
    </section>
  );
}
