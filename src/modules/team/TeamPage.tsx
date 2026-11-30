import { useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useLocalState } from "../../core/localState";
import { useActivity } from "../../core/activity/activity";
import {
  ACTIONS, COLORS, ROLES, can, exportTeam, importTeam, log, mergeTeams, newTeam, removeMember, setRole, uid,
  type Action, type DocItem, type Team, type TeamRole, type TeamState, type TaskStatus,
} from "./model";
import "./team.css";

type Tab = "overview" | "board" | "discuss" | "docs" | "members" | "settings";
const TABS: Tab[] = ["overview", "board", "discuss", "docs", "members", "settings"];
const STATUSES: TaskStatus[] = ["todo", "doing", "done"];

export default function TeamPage() {
  const { t } = useI18n();
  useActivity("workspace", "main", t("module.workspace.title"), "#/workspace");
  const [st, setSt] = useLocalState<TeamState>("cv.team", { teams: [], current: "", me: {} });
  const [tab, setTab] = useState<Tab>("overview");
  const [name, setName] = useState("");
  const [owner, setOwner] = useState("");
  const [msg, setMsg] = useState("");
  const team = st.teams.find((x) => x.id === st.current) ?? st.teams[0];
  const meId = team ? st.me[team.id] ?? team.members[0]?.id : "";
  const me = team?.members.find((m) => m.id === meId);
  const allow = (a: Action) => can(me?.role, a);

  const save = (next: Team) => setSt((s) => ({ ...s, teams: s.teams.map((x) => (x.id === next.id ? next : x)) }));
  const act = (next: Team, key: string, arg = "") => save(log(next, meId, `${key}|${arg}`));
  const nameOf = (id?: string) => team?.members.find((m) => m.id === id)?.name ?? "—";
  const actText = (text: string) => {
    const [k, a] = text.split("|");
    return t(`team.act.${k}`, { x: a ?? "" });
  };
  const importFile = async (f: File | undefined, merge: boolean) => {
    if (!f) return;
    const r = importTeam(await f.text());
    if (r.error) return setMsg(t(`team.importError.${r.error}`));
    const inc = r.team!;
    setSt((s) => {
      const exists = s.teams.find((x) => x.id === inc.id);
      if (exists && merge) return { ...s, teams: s.teams.map((x) => (x.id === inc.id ? mergeTeams(x, inc) : x)), current: inc.id };
      const copy = exists ? { ...inc, id: uid("t") } : inc;
      return { ...s, teams: [...s.teams, copy], current: copy.id };
    });
    setMsg(t("team.imported"));
  };

  const create = (
    <div className="card">
      <h2 className="lab-section-title">{t("team.create")}</h2>
      <form className="row wrap" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim() || !owner.trim()) return;
        const tm = newTeam(name.trim(), owner.trim());
        setSt((s) => ({ teams: [...s.teams, tm], current: tm.id, me: { ...s.me, [tm.id]: tm.members[0].id } }));
        setName("");
      }}>
        <input className="lab-input" placeholder={t("team.teamName")} value={name} onChange={(e) => setName(e.target.value)} aria-label={t("team.teamName")} />
        <input className="lab-input" placeholder={t("team.yourName")} value={owner} onChange={(e) => setOwner(e.target.value)} aria-label={t("team.yourName")} />
        <button className="btn primary" type="submit" disabled={!name.trim() || !owner.trim()}>{t("team.create")}</button>
        <label className="btn">⬆ {t("team.import")}<input type="file" accept=".json" hidden onChange={(e) => importFile(e.target.files?.[0], false)} /></label>
      </form>
      {msg && <p className="small">{msg}</p>}
    </div>
  );

  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.workspace.title")}</h1>
        <p className="muted">{t("team.intro")}</p>
      </header>
      {!team ? (
        <>
          {create}
          <SyncNote />
        </>
      ) : (
        <>
          <div className="lab-toolbar">
            <select className="lab-select" value={team.id} onChange={(e) => setSt({ ...st, current: e.target.value })} aria-label={t("team.team")}>
              {st.teams.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
            <label className="small row">
              {t("team.actingAs")}
              <select className="lab-select" value={meId} onChange={(e) => setSt({ ...st, me: { ...st.me, [team.id]: e.target.value } })}>
                {team.members.map((m) => <option key={m.id} value={m.id}>{m.name} · {t(`team.role.${m.role}`)}</option>)}
              </select>
            </label>
            <span className="grow" />
            <button type="button" className="btn" onClick={() => setSt({ ...st, current: "__new" })}>+ {t("team.newTeam")}</button>
          </div>
          {st.current === "__new" ? create : (
            <>
              <div className="tabs" role="tablist" aria-label={t("module.workspace.title")}>
                {TABS.map((x) => (
                  <button key={x} type="button" role="tab" aria-selected={tab === x} className="tab" onClick={() => setTab(x)}>{t(`team.tab.${x}`)}</button>
                ))}
              </div>
              {tab === "overview" && <Overview team={team} actText={actText} nameOf={nameOf} />}
              {tab === "board" && <Board team={team} me={meId} allow={allow} act={act} nameOf={nameOf} />}
              {tab === "discuss" && <Discuss team={team} me={meId} allow={allow} act={act} nameOf={nameOf} />}
              {tab === "docs" && <Docs team={team} me={meId} allow={allow} act={act} nameOf={nameOf} />}
              {tab === "members" && <Members team={team} me={meId} allow={allow} act={act} onError={setMsg} />}
              {tab === "settings" && (
                <div className="lab-grid-2">
                  <div className="card form-grid">
                    <h3 className="lab-section-title">{t("team.tab.settings")}</h3>
                    <label className="small">{t("team.teamName")}
                      <input className="lab-input" value={team.name} disabled={!allow("changeRoles")} onChange={(e) => save({ ...team, name: e.target.value })} />
                    </label>
                    <div className="row wrap">
                      <button type="button" className="btn" onClick={() => download(`${team.name}.team.json`, exportTeam(team))}>⬇ {t("team.export")}</button>
                      <label className="btn">⬆ {t("team.importMerge")}<input type="file" accept=".json" hidden onChange={(e) => importFile(e.target.files?.[0], true)} /></label>
                      <button type="button" className="btn danger" disabled={!allow("deleteTeam")} onClick={() => {
                        if (!confirm(t("team.confirmDelete", { name: team.name }))) return;
                        setSt((s) => ({ ...s, teams: s.teams.filter((x) => x.id !== team.id), current: "" }));
                      }}>{t("team.deleteTeam")}</button>
                    </div>
                    {msg && <p className="small">{msg}</p>}
                    <p className="small muted">{t("team.exportHelp")}</p>
                  </div>
                  <SyncNote />
                </div>
              )}
              {msg && tab === "members" && <p className="small err-text">{msg}</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}

interface P { team: Team; me: string; allow: (a: Action) => boolean; act: (t: Team, key: string, arg?: string) => void; nameOf: (id?: string) => string }

function Overview({ team, actText, nameOf }: { team: Team; actText: (s: string) => string; nameOf: (id?: string) => string }) {
  const { t } = useI18n();
  const done = team.tasks.filter((x) => x.status === "done").length;
  return (
    <div className="lab-grid-2">
      <div className="card">
        <div className="row wrap">
          <div className="lab-stat"><strong>{team.members.length}</strong><span>{t("team.tab.members")}</span></div>
          <div className="lab-stat"><strong>{team.projects.length}</strong><span>{t("team.projects")}</span></div>
          <div className="lab-stat"><strong>{done}/{team.tasks.length}</strong><span>{t("team.tasksDone")}</span></div>
          <div className="lab-stat"><strong>{team.docs.length}</strong><span>{t("team.tab.docs")}</span></div>
        </div>
        <h3 className="lab-section-title mt">{t("team.tab.members")}</h3>
        <div className="row wrap">{team.members.map((m) => <span key={m.id} className="tm-chip"><i style={{ background: m.color }} />{m.name} <span className="muted small">{t(`team.role.${m.role}`)}</span></span>)}</div>
      </div>
      <div className="card">
        <h3 className="lab-section-title">{t("team.activity")}</h3>
        <ol className="tm-feed">
          {team.activity.slice(0, 25).map((a, i) => (
            <li key={i}><strong>{nameOf(a.who)}</strong> {actText(a.text)} <span className="muted small">{new Date(a.at).toLocaleString()}</span></li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Board({ team, me, allow, act, nameOf }: P) {
  const { t } = useI18n();
  const [project, setProject] = useState(team.projects[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [pname, setPname] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const pr = team.projects.find((p) => p.id === project) ?? team.projects[0];
  const tasks = team.tasks.filter((x) => x.projectId === pr?.id);
  const upd = (id: string, patch: Partial<Team["tasks"][number]>, key: string, arg: string) => act({ ...team, tasks: team.tasks.map((x) => (x.id === id ? { ...x, ...patch } : x)) }, key, arg);
  return (
    <>
      <div className="lab-toolbar">
        <select className="lab-select" value={pr?.id} onChange={(e) => setProject(e.target.value)} aria-label={t("team.projects")}>
          {team.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {allow("manageProjects") && (
          <form className="row" onSubmit={(e) => {
            e.preventDefault();
            if (!pname.trim()) return;
            const id = uid("p");
            act({ ...team, projects: [...team.projects, { id, name: pname.trim(), desc: "" }] }, "project", pname.trim());
            setProject(id);
            setPname("");
          }}>
            <input className="lab-input" value={pname} onChange={(e) => setPname(e.target.value)} placeholder={t("team.newProject")} aria-label={t("team.newProject")} />
            <button className="btn" type="submit">+</button>
          </form>
        )}
        {allow("editTasks") && pr && (
          <form className="row grow" onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            act({ ...team, tasks: [...team.tasks, { id: uid("k"), projectId: pr.id, title: title.trim(), status: "todo", comments: [] }] }, "task", title.trim());
            setTitle("");
          }}>
            <input className="lab-input grow" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("team.newTask")} aria-label={t("team.newTask")} />
            <button className="btn primary" type="submit">{t("team.add")}</button>
          </form>
        )}
      </div>
      {!allow("editTasks") && <p className="small muted">{t("team.readOnly")}</p>}
      <div className="tm-board">
        {STATUSES.map((s) => (
          <div key={s} className="co-col" onDragOver={(e) => allow("editTasks") && e.preventDefault()} onDrop={(e) => {
            const id = e.dataTransfer.getData("text/x-task");
            const tk = team.tasks.find((x) => x.id === id);
            if (tk && tk.status !== s) upd(id, { status: s }, "moved", `${tk.title} → ${t(`team.status.${s}`)}`);
          }}>
            <div className="co-col-head">{t(`team.status.${s}`)} <span className="muted">{tasks.filter((x) => x.status === s).length}</span></div>
            {tasks.filter((x) => x.status === s).map((x) => (
              <article key={x.id} className="co-card" draggable={allow("editTasks")} onDragStart={(e) => e.dataTransfer.setData("text/x-task", x.id)}>
                <div className="small"><strong>{x.title}</strong></div>
                <div className="co-meta small muted">
                  <span>👤 {nameOf(x.assignee)}</span>
                  {x.due && <span>📅 {x.due}</span>}
                  <button type="button" className="linkish" onClick={() => setOpen(open === x.id ? null : x.id)}>💬 {x.comments.length}</button>
                </div>
                {allow("editTasks") && (
                  <div className="row wrap">
                    <select className="lab-select small" value={x.assignee ?? ""} onChange={(e) => upd(x.id, { assignee: e.target.value || undefined }, "assigned", `${x.title} → ${nameOf(e.target.value)}`)} aria-label={t("team.assignee")}>
                      <option value="">{t("team.unassigned")}</option>
                      {team.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                    <input type="date" className="lab-input small" value={x.due ?? ""} onChange={(e) => upd(x.id, { due: e.target.value || undefined }, "due", x.title)} aria-label={t("team.due")} />
                    {STATUSES.filter((y) => y !== s).map((y) => <button key={y} type="button" className="btn small" onClick={() => upd(x.id, { status: y }, "moved", `${x.title} → ${t(`team.status.${y}`)}`)}>→ {t(`team.status.${y}`)}</button>)}
                    {allow("delete") && <button type="button" className="btn small" onClick={() => act({ ...team, tasks: team.tasks.filter((y) => y.id !== x.id) }, "deleted", x.title)} aria-label={t("lab.delete")}>🗑</button>}
                  </div>
                )}
                {open === x.id && (
                  <div className="tm-comments">
                    {x.comments.map((c) => <p key={c.id} className="small"><strong>{nameOf(c.author)}:</strong> {c.text}</p>)}
                    {allow("comment") && (
                      <form className="row" onSubmit={(e) => {
                        e.preventDefault();
                        if (!comment.trim()) return;
                        upd(x.id, { comments: [...x.comments, { id: uid("c"), author: me, text: comment.trim(), at: Date.now() }] }, "commented", x.title);
                        setComment("");
                      }}>
                        <input className="lab-input grow small" value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("team.writeComment")} aria-label={t("team.writeComment")} />
                        <button className="btn small" type="submit">↵</button>
                      </form>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function Discuss({ team, me, allow, act, nameOf }: P) {
  const { t } = useI18n();
  const [sel, setSel] = useState<string | null>(team.threads[0]?.id ?? null);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const th = team.threads.find((x) => x.id === sel);
  return (
    <div className="tm-split">
      <div className="card">
        {allow("post") && (
          <form className="row" onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            const id = uid("d");
            act({ ...team, threads: [{ id, title: title.trim(), author: me, at: Date.now(), posts: [] }, ...team.threads] }, "thread", title.trim());
            setSel(id);
            setTitle("");
          }}>
            <input className="lab-input grow" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("team.newThread")} aria-label={t("team.newThread")} />
            <button className="btn" type="submit">+</button>
          </form>
        )}
        {team.threads.map((x) => (
          <button key={x.id} type="button" className="lab-list-btn" aria-pressed={sel === x.id} onClick={() => setSel(x.id)}>
            {x.title} <span className="muted small">· {x.posts.length}</span>
          </button>
        ))}
        {!team.threads.length && <p className="small muted">{t("team.noThreads")}</p>}
      </div>
      <div className="card">
        {th ? (
          <>
            <h3 className="lab-section-title">{th.title}</h3>
            <p className="small muted">{nameOf(th.author)} · {new Date(th.at).toLocaleString()}</p>
            {th.posts.map((p) => (
              <div key={p.id} className="tm-post"><strong>{nameOf(p.author)}</strong> <span className="muted small">{new Date(p.at).toLocaleString()}</span><p>{p.text}</p></div>
            ))}
            {allow("post") && (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!text.trim()) return;
                act({ ...team, threads: team.threads.map((x) => (x.id === th.id ? { ...x, posts: [...x.posts, { id: uid("c"), author: me, text: text.trim(), at: Date.now() }] } : x)) }, "replied", th.title);
                setText("");
              }}>
                <textarea className="lab-textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("team.reply")} aria-label={t("team.reply")} />
                <button className="btn primary" type="submit">{t("team.send")}</button>
              </form>
            )}
          </>
        ) : <p className="muted">{t("team.pickThread")}</p>}
      </div>
    </div>
  );
}

function Docs({ team, me, allow, act, nameOf }: P) {
  const { t } = useI18n();
  const [sel, setSel] = useState<string | null>(team.docs[0]?.id ?? null);
  const [draft, setDraft] = useState<DocItem | null>(null);
  const doc = team.docs.find((x) => x.id === sel);
  const cur = draft && draft.id === sel ? draft : doc;
  const add = (kind: DocItem["kind"]) => {
    const d: DocItem = { id: uid("o"), title: kind === "doc" ? t("team.untitledDoc") : "snippet.js", kind, lang: kind === "code" ? "javascript" : undefined, body: "", updatedBy: me, updatedAt: Date.now() };
    act({ ...team, docs: [d, ...team.docs] }, kind === "doc" ? "doc" : "code", d.title);
    setSel(d.id);
    setDraft(d);
  };
  return (
    <div className="tm-split">
      <div className="card">
        {allow("editDocs") && <div className="row wrap"><button type="button" className="btn small" onClick={() => add("doc")}>+ 📄 {t("team.doc")}</button><button type="button" className="btn small" onClick={() => add("code")}>+ {"</>"} {t("team.code")}</button></div>}
        {team.docs.map((d) => (
          <button key={d.id} type="button" className="lab-list-btn" aria-pressed={sel === d.id} onClick={() => (setSel(d.id), setDraft(null))}>
            {d.kind === "doc" ? "📄" : "</>"} {d.title}
          </button>
        ))}
        {!team.docs.length && <p className="small muted">{t("team.noDocs")}</p>}
      </div>
      <div className="card">
        {cur ? (
          <div className="form-grid">
            <div className="row wrap">
              <input className="lab-input grow" value={cur.title} disabled={!allow("editDocs")} onChange={(e) => setDraft({ ...cur, title: e.target.value })} aria-label={t("lab.name")} />
              {cur.kind === "code" && (
                <select className="lab-select" value={cur.lang} disabled={!allow("editDocs")} onChange={(e) => setDraft({ ...cur, lang: e.target.value })} aria-label="language">
                  {["javascript", "typescript", "python", "sql", "html", "css", "java", "go", "rust", "bash"].map((x) => <option key={x}>{x}</option>)}
                </select>
              )}
            </div>
            <textarea className={`lab-textarea${cur.kind === "code" ? " lab-mono" : ""}`} rows={16} spellCheck={cur.kind === "doc"} value={cur.body} readOnly={!allow("editDocs")} onChange={(e) => setDraft({ ...cur, body: e.target.value })} aria-label={cur.title} />
            <div className="row wrap">
              <span className="small muted grow">{t("team.lastEdit", { who: nameOf(cur.updatedBy), when: new Date(cur.updatedAt).toLocaleString() })}</span>
              {allow("editDocs") && <button type="button" className="btn primary" disabled={!draft} onClick={() => {
                act({ ...team, docs: team.docs.map((x) => (x.id === cur.id ? { ...cur, updatedBy: me, updatedAt: Date.now() } : x)) }, "edited", cur.title);
                setDraft(null);
              }}>{t("lab.save")}</button>}
              <button type="button" className="btn" onClick={() => navigator.clipboard?.writeText(cur.body)}>{t("team.copy")}</button>
              {allow("delete") && <button type="button" className="btn" onClick={() => (act({ ...team, docs: team.docs.filter((x) => x.id !== cur.id) }, "deleted", cur.title), setSel(null), setDraft(null))}>{t("lab.delete")}</button>}
            </div>
          </div>
        ) : <p className="muted">{t("team.pickDoc")}</p>}
      </div>
    </div>
  );
}

function Members({ team, allow, act, onError }: Omit<P, "nameOf"> & { onError: (m: string) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [role, setRoleSel] = useState<TeamRole>("member");
  return (
    <div className="lab-grid-2">
      <div className="card">
        {allow("invite") && (
          <form className="row wrap" onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            const assignable = allow("changeRoles") ? role : role === "owner" ? "admin" : role;
            act({ ...team, members: [...team.members, { id: uid("m"), name: name.trim(), role: assignable, color: COLORS[team.members.length % COLORS.length] }] }, "joined", name.trim());
            setName("");
          }}>
            <input className="lab-input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t("team.memberName")} aria-label={t("team.memberName")} />
            <select className="lab-select" value={role} onChange={(e) => setRoleSel(e.target.value as TeamRole)} aria-label={t("team.roleLabel")}>
              {ROLES.filter((r) => allow("changeRoles") || r !== "owner").map((r) => <option key={r} value={r}>{t(`team.role.${r}`)}</option>)}
            </select>
            <button className="btn primary" type="submit">{t("team.addMember")}</button>
          </form>
        )}
        <table className="lab-table">
          <tbody>
            {team.members.map((m) => (
              <tr key={m.id}>
                <td><span className="tm-chip"><i style={{ background: m.color }} />{m.name}</span></td>
                <td>
                  <select className="lab-select" value={m.role} disabled={!allow("changeRoles")} onChange={(e) => {
                    const next = setRole(team, m.id, e.target.value as TeamRole);
                    if (!next) return onError(t("team.needOwner"));
                    onError("");
                    act(next, "role", `${m.name} → ${t(`team.role.${e.target.value}`)}`);
                  }} aria-label={t("team.roleLabel")}>
                    {ROLES.map((r) => <option key={r} value={r}>{t(`team.role.${r}`)}</option>)}
                  </select>
                </td>
                <td>{allow("invite") && <button type="button" className="btn small" onClick={() => {
                  const next = removeMember(team, m.id);
                  if (!next) return onError(t("team.needOwner"));
                  act(next, "left", m.name);
                }}>{t("team.remove")}</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card">
        <h3 className="lab-section-title">{t("team.permissions")}</h3>
        <table className="lab-table tm-perm">
          <thead><tr><th />{ROLES.map((r) => <th key={r}>{t(`team.role.${r}`)}</th>)}</tr></thead>
          <tbody>
            {ACTIONS.map((a) => (
              <tr key={a}><td>{t(`team.perm.${a}`)}</td>{ROLES.map((r) => <td key={r} className="center">{can(r, a) ? "✓" : "·"}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SyncNote() {
  const { t } = useI18n();
  return (
    <div className="card tm-sync">
      <h3 className="lab-section-title">🔄 {t("team.syncTitle")}</h3>
      <p className="small">{t("team.syncNow")}</p>
      <p className="small"><strong>{t("team.syncNeedTitle")}</strong></p>
      <ul className="small">
        {[1, 2, 3, 4, 5].map((i) => <li key={i}>{t(`team.syncNeed${i}`)}</li>)}
      </ul>
    </div>
  );
}

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
