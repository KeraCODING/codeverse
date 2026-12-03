import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { Icon } from "../../ui/Icon";
import { GhostMark } from "../../ui/brand/GhostMark";
import { emit } from "../../core/events/bus";
import { setProjectStacks } from "../../ui/fx/rainConfig";
import { askMentor } from "../mentor/store";
import { StudioEditor, type StudioEditorHandle } from "./StudioEditor";
import { TerminalView } from "./TerminalView";
import { BuildPanel } from "./BuildPanel";
import { GitPanel } from "./GitPanel";
import { NewProject } from "./NewProject";
import {
  errorCode, errorText, fs, git, invoke, isTauri, languageOf, openWorkspace, pickFolder, recentWorkspaces, forgetWorkspace, closeWorkspace,
  useWorkspace, type Entry, type SearchHit, type ShellInfo, type GitStatus,
} from "./api";
import "./studio.css";

interface Doc { path: string; text: string; saved: string; modifiedMs: number; lang: string }
type Side = "explorer" | "search" | "git" | "build";
type Bottom = "terminal" | "output" | "problems";
interface Problem { file: string; line: number; message: string }
interface Term { key: number; shell: string; name: string }

const SIDES: { id: Side; icon: "folder" | "search" | "branch" | "play" }[] = [
  { id: "explorer", icon: "folder" }, { id: "search", icon: "search" }, { id: "git", icon: "branch" }, { id: "build", icon: "play" },
];

export default function StudioPage() {
  const { t } = useI18n();
  const ws = useWorkspace();
  const desktop = isTauri();
  const [side, setSide] = useState<Side>("explorer");
  const [sideOpen, setSideOpen] = useState(true);
  const [bottom, setBottom] = useState<Bottom>("terminal");
  const [bottomOpen, setBottomOpen] = useState(false);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [split, setSplit] = useState<string | null>(null); // path shown in the right group
  const [cursor, setCursor] = useState({ line: 1, col: 1, sel: 0 });
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [confirmClose, setConfirmClose] = useState<string | null>(null);
  const [problems, setProblems] = useState<Problem[]>([]);
  const [output, setOutput] = useState<string[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [activeTerm, setActiveTerm] = useState<number | null>(null);
  const [shells, setShells] = useState<ShellInfo[]>([]);
  const [branch, setBranch] = useState<GitStatus | null>(null);
  const [tree, setTree] = useState(0); // bump to reload the explorer
  const editors = useRef(new Map<string, StudioEditorHandle | null>());
  const tabSize = 4;
  const wrap = false;

  const flash = (kind: "ok" | "err", text: string) => {
    setNotice({ kind, text });
    window.setTimeout(() => setNotice((n) => (n?.text === text ? null : n)), 4000);
  };

  // Re-open the last workspace after a restart (the backend validates it again).
  useEffect(() => {
    if (!desktop || ws) return;
    const last = recentWorkspaces()[0];
    if (last) void openWorkspace(last.root).catch(() => {});
  }, [desktop, ws]);

  useEffect(() => {
    setDocs([]);
    setActive(null);
    setSplit(null);
    setProblems([]);
    setBranch(null);
    if (ws) {
      emit("project.open", ws.name, { project: ws.name, detail: ws.root });
      void git.status().then(setBranch, () => {});
      void invoke<{ stacks: string[] }>("build_detect").then((d) => setProjectStacks(d.stacks), () => {});
    }
  }, [ws?.root]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (desktop) void invoke<ShellInfo[]>("term_shells").then(setShells, () => {});
  }, [desktop]);

  const openFile = useCallback(async (path: string, line?: number) => {
    const existing = docs.find((d) => d.path === path);
    if (!existing) {
      try {
        const f = await fs.read(path);
        setDocs((ds) => (ds.some((d) => d.path === path) ? ds : [...ds, { path, text: f.content, saved: f.content, modifiedMs: f.modifiedMs, lang: languageOf(path) }]));
      } catch (e) {
        flash("err", errorCode(e) === "conflict" ? t("studio.binary", { name: path }) : errorText(e));
        return;
      }
    }
    setActive(path);
    if (line) window.setTimeout(() => editors.current.get(`L:${path}`)?.goto(line), 60);
  }, [docs, t]);

  const save = useCallback(async (path: string | null, force = false) => {
    const d = docs.find((x) => x.path === path);
    if (!d) return;
    try {
      const m = await fs.write(d.path, d.text, force ? null : d.modifiedMs);
      setDocs((ds) => ds.map((x) => (x.path === d.path ? { ...x, saved: x.text, modifiedMs: m } : x)));
      emit("file.save", d.path, { project: ws?.name });
      flash("ok", t("studio.saved", { name: d.path }));
      void git.status().then(setBranch, () => {});
    } catch (e) {
      if (errorCode(e) === "conflict" && window.confirm(t("studio.overwrite"))) return save(path, true);
      flash("err", errorText(e));
    }
  }, [docs, t, ws?.name]);

  const saveAll = () => docs.filter((d) => d.text !== d.saved).forEach((d) => void save(d.path));

  const closeTab = (path: string, force = false) => {
    const d = docs.find((x) => x.path === path);
    if (d && d.text !== d.saved && !force) return setConfirmClose(path);
    const rest = docs.filter((x) => x.path !== path);
    setDocs(rest);
    editors.current.delete(`L:${path}`);
    editors.current.delete(`R:${path}`);
    if (active === path) setActive(rest.at(-1)?.path ?? null);
    if (split === path) setSplit(null);
  };

  // Global keys while the studio is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === "`") {
        e.preventDefault();
        setBottomOpen((o) => !o);
        setBottom("terminal");
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveAll();
      } else if (mod && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setSide("search");
        setSideOpen(true);
      } else if (mod && e.key === "\\") {
        e.preventDefault();
        setSplit((s) => (s ? null : active));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Warn before leaving the app with unsaved files.
  const dirty = docs.filter((d) => d.text !== d.saved).length;
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const newTerminal = (shell?: string) => {
    const s = shell ?? shells[0]?.id;
    if (!s) return flash("err", t("studio.noShell"));
    const key = Date.now();
    const name = shells.find((x) => x.id === s)?.name ?? s;
    setTerms((ts) => [...ts, { key, shell: s, name: `${name} ${ts.filter((x) => x.shell === s).length + 1}` }]);
    setActiveTerm(key);
    setBottom("terminal");
    setBottomOpen(true);
  };

  const activeDoc = docs.find((d) => d.path === active) ?? null;
  const ask = (kind: "explain" | "fix" | "review") => {
    if (!activeDoc) return;
    const h = editors.current.get(`L:${activeDoc.path}`);
    const sel = h?.getSelection() || "";
    const code = sel || activeDoc.text.slice(0, 12000);
    const issues = problems.filter((p) => activeDoc.path.endsWith(p.file) || p.file.endsWith(activeDoc.path)).map((p) => `${p.file}:${p.line} ${p.message}`).join("\n");
    askMentor(t(`studio.ask.${kind}`), { title: activeDoc.path, language: activeDoc.lang, code, extra: issues || undefined });
  };

  if (!desktop) {
    return (
      <section className="page wide" aria-labelledby="page-title">
        <header className="page-head"><h1 id="page-title">{t("module.studio.title")}</h1><p className="muted">{t("module.studio.desc")}</p></header>
        <div className="banner">{t("studio.desktopOnly")}</div>
      </section>
    );
  }

  if (!ws) {
    return <StudioWelcome onOpen={(dir) => openWorkspace(dir).catch((e) => flash("err", errorText(e)))} notice={notice} />;
  }

  return (
    <section className="studio" aria-label={t("module.studio.title")}>
      <nav className="st-activity" aria-label={t("studio.views")}>
        {SIDES.map((s) => (
          <button key={s.id} type="button" className="st-act" aria-pressed={sideOpen && side === s.id} title={t(`studio.side.${s.id}`)} onClick={() => (side === s.id ? setSideOpen((o) => !o) : (setSide(s.id), setSideOpen(true)))}>
            <Icon name={s.icon} size={20} />
          </button>
        ))}
        <button type="button" className="st-act" title={t("studio.mentor")} onClick={() => askMentor("", activeDoc ? { title: activeDoc.path, language: activeDoc.lang, code: editors.current.get(`L:${activeDoc.path}`)?.getSelection() || "" } : undefined)}>
          <GhostMark size={22} />
        </button>
        <span className="st-act-spacer" />
        <button type="button" className="st-act" title={t("studio.terminal.toggle")} aria-pressed={bottomOpen} onClick={() => setBottomOpen((o) => !o)}>
          <Icon name="terminal" size={20} />
        </button>
      </nav>

      {sideOpen && (
        <aside className="st-side">
          <div className="st-side-head">
            <span>{t(`studio.side.${side}`)}</span>
            {side === "explorer" && (
              <span className="row">
                <button type="button" className="icon-btn" title={t("studio.newFile")} onClick={() => void createEntry("", false)}><Icon name="plus" size={15} /></button>
                <button type="button" className="icon-btn" title={t("studio.newFolder")} onClick={() => void createEntry("", true)}><Icon name="folder" size={15} /></button>
                <button type="button" className="icon-btn" title={t("studio.refresh")} onClick={() => setTree((n) => n + 1)}><Icon name="route" size={15} /></button>
              </span>
            )}
          </div>
          {side === "explorer" && (
            <div className="st-tree" key={tree}>
              <div className="st-root row between">
                <b title={ws.root}>{ws.name}</b>
                <button type="button" className="icon-btn" title={t("studio.closeFolder")} onClick={() => (dirty && !window.confirm(t("studio.unsavedLeave")) ? null : closeWorkspace())}>✕</button>
              </div>
              <TreeDir rel="" depth={0} onOpen={(p) => void openFile(p)} active={active} gitFiles={branch?.files ?? []} onChanged={() => setTree((n) => n + 1)} onError={(m) => flash("err", m)} />
            </div>
          )}
          {side === "search" && <SearchPanel onOpen={(p, l) => void openFile(p, l)} />}
          {side === "git" && <GitPanel onOpen={(p) => void openFile(p)} onStatus={setBranch} onDiff={(text) => (setOutput(text.split("\n")), setBottom("output"), setBottomOpen(true))} />}
          {side === "build" && (
            <BuildPanel
              onStart={() => { setOutput([]); setProblems([]); setBottom("output"); setBottomOpen(true); }}
              onLine={(l) => setOutput((o) => (o.length > 20000 ? [...o.slice(-15000), l] : [...o, l]))}
              onProblem={(p) => setProblems((ps) => (ps.length < 500 ? [...ps, p] : ps))}
            />
          )}
        </aside>
      )}

      <div className="st-main">
        <div className="st-groups" data-split={!!split}>
          {[{ g: "L", path: active }, ...(split ? [{ g: "R", path: split }] : [])].map(({ g, path }) => (
            <div className="st-group" key={g} onFocusCapture={() => g === "L" || setSplit(path)}>
              <div className="st-tabs" role="tablist">
                {docs.map((d) => (
                  <div key={d.path} role="tab" aria-selected={path === d.path} className="st-tab" title={d.path}
                    onClick={() => (g === "L" ? setActive(d.path) : setSplit(d.path))}
                    onAuxClick={(e) => e.button === 1 && closeTab(d.path)}>
                    <span className="st-tab-name">{d.path.split("/").pop()}</span>
                    <button type="button" className="st-tab-x" aria-label={t("studio.closeTab")} onClick={(e) => (e.stopPropagation(), closeTab(d.path))}>
                      {d.text !== d.saved ? "●" : "×"}
                    </button>
                  </div>
                ))}
                <span className="st-tabs-tools">
                  {g === "L" && activeDoc && (
                    <>
                      <button type="button" className="icon-btn" title={t("studio.find")} onClick={() => editors.current.get(`L:${activeDoc.path}`)?.openSearch()}><Icon name="search" size={15} /></button>
                      <button type="button" className="icon-btn" title={t("studio.split")} aria-pressed={!!split} onClick={() => setSplit((s) => (s ? null : activeDoc.path))}><Icon name="layers" size={15} /></button>
                      <button type="button" className="btn small" onClick={() => ask("explain")}>{t("studio.ask.explainShort")}</button>
                    </>
                  )}
                </span>
              </div>
              <div className="st-editors">
                {docs.map((d) => (
                  <StudioEditor
                    key={`${g}:${d.path}`}
                    ref={(h) => void editors.current.set(`${g}:${d.path}`, h)}
                    initial={d.text}
                    language={d.lang}
                    visible={path === d.path}
                    tabSize={tabSize}
                    wrap={wrap}
                    onChange={(text) => setDocs((ds) => ds.map((x) => (x.path === d.path ? { ...x, text } : x)))}
                    onSave={() => void save(d.path)}
                    onCursor={(line, col, sel) => setCursor({ line, col, sel })}
                  />
                ))}
                {!path && <EditorEmpty />}
              </div>
            </div>
          ))}
        </div>

        {bottomOpen && (
          <div className="st-bottom">
            <div className="st-bottom-tabs" role="tablist">
              {(["terminal", "output", "problems"] as Bottom[]).map((b) => (
                <button key={b} type="button" role="tab" aria-selected={bottom === b} className="st-btab" onClick={() => setBottom(b)}>
                  {t(`studio.bottom.${b}`)}{b === "problems" && problems.length ? ` (${problems.length})` : ""}
                </button>
              ))}
              {bottom === "terminal" && (
                <span className="st-term-tabs">
                  {terms.map((x) => (
                    <span key={x.key} className="st-ttab" aria-selected={activeTerm === x.key} onClick={() => setActiveTerm(x.key)}
                      onDoubleClick={() => { const n = window.prompt(t("studio.terminal.rename"), x.name); if (n) setTerms((ts) => ts.map((y) => (y.key === x.key ? { ...y, name: n.slice(0, 40) } : y))); }}>
                      {x.name}
                      <button type="button" aria-label={t("studio.closeTab")} onClick={(e) => { e.stopPropagation(); setTerms((ts) => ts.filter((y) => y.key !== x.key)); if (activeTerm === x.key) setActiveTerm(null); }}>×</button>
                    </span>
                  ))}
                  <select aria-label={t("studio.terminal.new")} value="" onChange={(e) => e.target.value && newTerminal(e.target.value)}>
                    <option value="">+ {t("studio.terminal.new")}</option>
                    {shells.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </span>
              )}
              <button type="button" className="icon-btn st-bottom-x" aria-label={t("studio.closePanel")} onClick={() => setBottomOpen(false)}>×</button>
            </div>
            <div className="st-bottom-body">
              {terms.map((x) => (
                <TerminalView key={x.key} shell={x.shell} visible={bottom === "terminal" && (activeTerm ?? terms.at(-1)?.key) === x.key} fontSize={13} scrollback={5000}
                  onExit={() => {}} onError={(m) => flash("err", m)} />
              ))}
              {bottom === "terminal" && terms.length === 0 && (
                <div className="st-empty"><p>{t("studio.terminal.empty")}</p><button type="button" className="btn primary" onClick={() => newTerminal()}>{t("studio.terminal.new")}</button></div>
              )}
              {bottom === "output" && <pre className="st-output" aria-live="polite">{output.join("\n") || t("studio.output.empty")}</pre>}
              {bottom === "problems" && (
                <ul className="st-problems">
                  {problems.length === 0 && <li className="muted">{t("studio.problems.none")}</li>}
                  {problems.map((p, i) => (
                    <li key={i}><button type="button" onClick={() => void openFile(p.file.replace(/\\/g, "/").replace(/^\.\//, ""), p.line)}><b>{p.file}:{p.line}</b> {p.message}</button></li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <footer className="st-status">
          <span title={t("studio.side.git")}>⎇ {branch?.isRepo ? branch.branch : t("studio.noRepo")}{branch?.files.length ? ` · ${branch.files.length}` : ""}</span>
          {problems.length > 0 && <span className="st-warn">⚠ {problems.length}</span>}
          <span className="st-status-fill" role="status">{notice?.text}</span>
          {activeDoc && <span>{t("studio.lnCol", { line: cursor.line, col: cursor.col })}{cursor.sel ? ` (${cursor.sel})` : ""}</span>}
          {activeDoc && <span>{t("studio.spaces", { n: tabSize })}</span>}
          {activeDoc && <span>UTF-8</span>}
          {activeDoc && <span className="st-lang">{activeDoc.lang}</span>}
        </footer>
      </div>

      <ConfirmDialog
        open={!!confirmClose}
        title={t("studio.unsavedTitle")}
        body={t("studio.unsavedBody", { name: confirmClose ?? "" })}
        confirmLabel={t("studio.discard")}
        cancelLabel={t("common.cancel")}
        danger
        onConfirm={() => { const p = confirmClose; setConfirmClose(null); if (p) closeTab(p, true); }}
        onClose={() => setConfirmClose(null)}
      />
    </section>
  );

  async function createEntry(dir: string, folder: boolean) {
    const name = window.prompt(folder ? t("studio.newFolder") : t("studio.newFile"));
    if (!name) return;
    const rel = dir ? `${dir}/${name}` : name;
    try {
      await fs.create(rel, folder);
      emit("file.create", rel, { project: ws?.name });
      setTree((n) => n + 1);
      if (!folder) void openFile(rel);
    } catch (e) {
      flash("err", errorText(e));
    }
  }
}

function EditorEmpty() {
  const { t } = useI18n();
  return (
    <div className="st-empty st-editor-empty">
      <GhostMark size={56} />
      <p className="muted">{t("studio.emptyEditor")}</p>
      <dl className="st-keys">
        <dt>Ctrl+S</dt><dd>{t("studio.key.save")}</dd>
        <dt>Ctrl+F</dt><dd>{t("studio.key.find")}</dd>
        <dt>Ctrl+Shift+F</dt><dd>{t("studio.key.search")}</dd>
        <dt>Ctrl+`</dt><dd>{t("studio.key.terminal")}</dd>
        <dt>Ctrl+\</dt><dd>{t("studio.key.split")}</dd>
        <dt>Ctrl+/</dt><dd>{t("studio.key.comment")}</dd>
        <dt>Alt+Click</dt><dd>{t("studio.key.multi")}</dd>
        <dt>Ctrl+J</dt><dd>{t("studio.key.mentor")}</dd>
      </dl>
    </div>
  );
}

function TreeDir(p: { rel: string; depth: number; active: string | null; gitFiles: { path: string; worktree: string; index: string }[]; onOpen: (p: string) => void; onChanged: () => void; onError: (m: string) => void }) {
  const { t } = useI18n();
  const [items, setItems] = useState<Entry[] | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [toTrash, setToTrash] = useState<Entry | null>(null);
  useEffect(() => {
    void fs.list(p.rel).then(setItems, (e) => p.onError(errorText(e)));
  }, [p.rel]); // eslint-disable-line react-hooks/exhaustive-deps
  const git = useMemo(() => new Map(p.gitFiles.map((f) => [f.path, f.worktree !== " " ? f.worktree : f.index])), [p.gitFiles]);
  if (!items) return <div className="st-tree-loading" style={{ paddingLeft: 12 + p.depth * 12 }}>…</div>;
  return (
    <ul className="st-tree-list" role="group">
      {items.map((e) => {
        const g = git.get(e.path);
        return (
          <li key={e.path}>
            <div className="st-node" data-active={p.active === e.path} style={{ paddingLeft: 8 + p.depth * 12 }}>
              <button type="button" className="st-node-main" onClick={() => (e.isDir ? setOpen((o) => ({ ...o, [e.path]: !o[e.path] })) : p.onOpen(e.path))} aria-expanded={e.isDir ? !!open[e.path] : undefined}>
                <span className="st-node-ico" aria-hidden="true">{e.isDir ? (open[e.path] ? "▾" : "▸") : fileGlyph(e.name)}</span>
                <span className="st-node-name" data-git={g ?? undefined}>{e.name}</span>
                {g && <span className="st-git-mark">{g === "?" ? "U" : g}</span>}
              </button>
              <span className="st-node-tools">
                <button type="button" title={t("studio.rename")} onClick={() => void rename(e)}>✎</button>
                <button type="button" title={t("studio.reveal")} onClick={() => void fs.reveal(e.path).catch((er) => p.onError(errorText(er)))}>↗</button>
                <button type="button" title={t("studio.delete")} onClick={() => setToTrash(e)}>🗑</button>
              </span>
            </div>
            {e.isDir && open[e.path] && <TreeDir {...p} rel={e.path} depth={p.depth + 1} />}
          </li>
        );
      })}
      <ConfirmDialog
        open={!!toTrash}
        title={t("studio.deleteTitle")}
        body={t("studio.deleteBody", { name: toTrash?.path ?? "" })}
        confirmLabel={t("studio.delete")}
        cancelLabel={t("common.cancel")}
        danger
        onConfirm={() => {
          const e = toTrash;
          setToTrash(null);
          if (e) void fs.trash(e.path).then(() => (emit("file.delete", e.path), p.onChanged()), (er) => p.onError(errorText(er)));
        }}
        onClose={() => setToTrash(null)}
      />
    </ul>
  );
  async function rename(e: Entry) {
    const name = window.prompt(t("studio.rename"), e.name);
    if (!name || name === e.name) return;
    const parent = e.path.includes("/") ? e.path.slice(0, e.path.lastIndexOf("/") + 1) : "";
    try {
      await fs.rename(e.path, parent + name);
      p.onChanged();
    } catch (er) {
      p.onError(errorText(er));
    }
  }
}

function fileGlyph(name: string): string {
  const l = languageOf(name);
  return ({ javascript: "JS", jsx: "JS", typescript: "TS", tsx: "TS", python: "PY", rust: "RS", cpp: "C+", csharp: "C#", java: "JV", go: "GO", html: "<>", css: "#", json: "{}", markdown: "M↓", yaml: "Y", xml: "<>", sql: "DB", shell: "$", powershell: "PS" } as Record<string, string>)[l] ?? "·";
}

function SearchPanel({ onOpen }: { onOpen: (path: string, line: number) => void }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (q.trim().length < 2) return;
    setBusy(true);
    try {
      setHits(await fs.search(q));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="st-search">
      <form onSubmit={(e) => (e.preventDefault(), void run())}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("studio.search.placeholder")} aria-label={t("studio.side.search")} autoFocus />
      </form>
      {busy && <p className="muted small">{t("studio.search.busy")}</p>}
      {hits && <p className="muted small">{t("studio.search.count", { n: hits.length })}</p>}
      <ul>
        {hits?.map((h, i) => (
          <li key={i}><button type="button" onClick={() => onOpen(h.path, h.line)}><b>{h.path}:{h.line}</b><span>{h.text}</span></button></li>
        ))}
      </ul>
    </div>
  );
}

function StudioWelcome({ onOpen, notice }: { onOpen: (dir: string) => void; notice: { kind: string; text: string } | null }) {
  const { t } = useI18n();
  const [recent, setRecent] = useState(recentWorkspaces);
  return (
    <section className="page wide st-welcome" aria-labelledby="page-title">
      <header className="page-head row wrap" style={{ gap: 16, alignItems: "center" }}>
        <GhostMark size={56} />
        <div>
          <h1 id="page-title">{t("module.studio.title")}</h1>
          <p className="muted">{t("studio.welcome")}</p>
        </div>
      </header>
      {notice && <div className={`banner${notice.kind === "err" ? " warn" : ""}`} role="status">{notice.text}</div>}
      <div className="st-welcome-grid">
        <div className="card">
          <h2>{t("studio.start")}</h2>
          <button type="button" className="btn primary" onClick={() => void pickFolder(t("studio.openFolder")).then((d) => d && onOpen(d))}>
            <Icon name="folder" size={16} /> {t("studio.openFolder")}
          </button>
          <h3 className="small muted" style={{ marginTop: 16 }}>{t("studio.recent")}</h3>
          {recent.length === 0 && <p className="muted small">{t("studio.recentNone")}</p>}
          <ul className="st-recent">
            {recent.map((w) => (
              <li key={w.root}>
                <button type="button" onClick={() => onOpen(w.root)}><b>{w.name}</b><span className="muted small">{w.root}</span></button>
                <button type="button" className="icon-btn" aria-label={t("studio.forget")} onClick={() => (forgetWorkspace(w.root), setRecent(recentWorkspaces()))}>×</button>
              </li>
            ))}
          </ul>
        </div>
        <NewProject />
      </div>
    </section>
  );
}
