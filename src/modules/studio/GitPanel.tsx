import { useCallback, useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { emit } from "../../core/events/bus";
import { errorText, git, useWorkspace, type GitCommit, type GitStatus } from "./api";

export function GitPanel({ onOpen, onStatus, onDiff }: { onOpen: (p: string) => void; onStatus: (s: GitStatus) => void; onDiff: (text: string) => void }) {
  const { t } = useI18n();
  const ws = useWorkspace();
  const [st, setSt] = useState<GitStatus | null>(null);
  const [log, setLog] = useState<GitCommit[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setErr(null);
    try {
      const s = await git.status();
      setSt(s);
      onStatus(s);
      if (s.isRepo) {
        setLog(await git.log(30).catch(() => []));
        setBranches(await git.branches().catch(() => []));
      }
    } catch (e) {
      setErr(errorText(e));
    }
  }, [onStatus]);
  useEffect(() => {
    void refresh();
  }, [refresh, ws?.root]);

  const act = async (f: () => Promise<unknown>, after?: () => void) => {
    setBusy(true);
    setErr(null);
    try {
      await f();
      after?.();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
      void refresh();
    }
  };

  if (!st) return <p className="muted small st-pad">{err ?? "…"}</p>;
  if (!st.isRepo)
    return (
      <div className="st-pad">
        <p className="muted small">{t("git.notRepo")}</p>
        <button type="button" className="btn small" disabled={busy} onClick={() => void act(() => git.init())}>{t("git.init")}</button>
        {err && <p className="small st-warn">{err}</p>}
      </div>
    );
  const staged = st.files.filter((f) => f.index !== " " && f.index !== "?");
  const changed = st.files.filter((f) => f.worktree !== " ");
  return (
    <div className="st-git">
      <div className="row wrap st-pad" style={{ gap: 6 }}>
        <select value={st.branch ?? ""} aria-label={t("git.branch")} onChange={(e) => void act(() => git.checkout(e.target.value, false), () => emit("git.branch", e.target.value, { project: ws?.name }))}>
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <button type="button" className="btn small" disabled={busy} onClick={() => { const b = window.prompt(t("git.newBranch")); if (b) void act(() => git.checkout(b, true), () => emit("git.branch", b, { project: ws?.name })); }}>+</button>
        <button type="button" className="btn small" disabled={busy || !st.upstream} title={st.upstream ?? t("git.noUpstream")} onClick={() => void act(() => git.sync(false), () => emit("git.sync", "pull", { project: ws?.name }))}>↓ {st.behind || ""}</button>
        <button type="button" className="btn small" disabled={busy} onClick={() => void act(() => git.sync(true), () => emit("git.sync", "push", { project: ws?.name }))}>↑ {st.ahead || ""}</button>
      </div>
      <form className="st-pad" onSubmit={(e) => { e.preventDefault(); const m = msg; void act(() => git.commit(m), () => { setMsg(""); emit("git.commit", m.split("\n")[0], { project: ws?.name }); }); }}>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} placeholder={t("git.message")} aria-label={t("git.message")} />
        <button type="submit" className="btn primary small" disabled={busy || !msg.trim() || staged.length === 0}>{t("git.commit", { n: staged.length })}</button>
      </form>
      {err && <p className="small st-warn st-pad">{err}</p>}
      <GitList title={t("git.staged")} files={staged} letter={(f) => f.index} action="−" onAction={(p) => void act(() => git.stage([p], false))} onOpen={onOpen} onDiff={(p) => void git.diff(p, true).then(onDiff, (e) => setErr(errorText(e)))} />
      <GitList title={t("git.changes")} files={changed} letter={(f) => (f.worktree === "?" ? "U" : f.worktree)} action="+" onAction={(p) => void act(() => git.stage([p], true))} onAll={() => void act(() => git.stage(changed.map((f) => f.path), true))} onOpen={onOpen} onDiff={(p) => void git.diff(p, false).then(onDiff, (e) => setErr(errorText(e)))} />
      <h4 className="st-pad">{t("git.history")}</h4>
      <ul className="st-log">
        {log.map((c) => <li key={c.hash} title={`${c.author} · ${c.date}`}><code>{c.hash}</code> {c.subject}</li>)}
      </ul>
    </div>
  );
}

function GitList(p: { title: string; files: { path: string; index: string; worktree: string }[]; letter: (f: { index: string; worktree: string }) => string; action: string; onAction: (p: string) => void; onAll?: () => void; onOpen: (p: string) => void; onDiff: (p: string) => void }) {
  if (!p.files.length) return null;
  return (
    <div className="st-git-list">
      <h4 className="st-pad row between">{p.title} ({p.files.length}) {p.onAll && <button type="button" className="icon-btn" onClick={p.onAll}>+ all</button>}</h4>
      <ul>
        {p.files.map((f) => (
          <li key={f.path}>
            <button type="button" className="st-git-file" onClick={() => p.onDiff(f.path)} onDoubleClick={() => p.onOpen(f.path)} title={f.path}>
              <span>{f.path}</span><b>{p.letter(f)}</b>
            </button>
            <button type="button" className="icon-btn" onClick={() => p.onAction(f.path)}>{p.action}</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
