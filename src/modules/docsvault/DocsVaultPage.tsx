// Ghost Docs Vault: your offline documentation library. Import Markdown, HTML, text and code
// files (or whole folders), write your own notes, tag them and search everything at once —
// together with the built-in cheat sheets.
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { searchCheats } from "../../content/cheatsheets";
import { Markdownish } from "../agents/Markdownish";
import { deleteDoc, fileToDoc, listDocs, putDoc, searchDocs, type VaultDoc } from "./vault";
import "./docsvault.css";

export default function DocsVaultPage() {
  const { t, locale } = useI18n();
  const [docs, setDocs] = useState<VaultDoc[] | null>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [edit, setEdit] = useState<VaultDoc | null>(null);
  const [del, setDel] = useState<VaultDoc | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const files = useRef<HTMLInputElement>(null);
  const folder = useRef<HTMLInputElement>(null);
  const reload = () => void listDocs().then(setDocs, (e) => (setDocs([]), setMsg(String(e))));
  useEffect(reload, []);

  const all = docs ?? [];
  const tags = useMemo(() => [...new Set(all.flatMap((d) => d.tags))].sort(), [all]);
  const hits = useMemo(() => (q.trim() ? searchDocs(all, q) : null), [all, q]);
  const cheats = useMemo(() => (q.trim().length > 1 ? searchCheats(q).slice(0, 6) : []), [q]);
  const visible = (hits ? hits.map((h) => h.doc) : all).filter((d) => !tag || d.tags.includes(tag));
  const open = all.find((d) => d.id === sel) ?? null;
  const hitFor = (id: string) => hits?.find((h) => h.doc.id === id);

  async function importFiles(list: FileList | null) {
    if (!list?.length) return;
    let ok = 0, skipped = 0;
    for (const f of Array.from(list).slice(0, 500)) {
      const d = await fileToDoc(f);
      if (d) { await putDoc(d); ok++; } else skipped++;
    }
    setMsg(t("dv.imported", { n: ok, skipped }));
    reload();
  }

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.docsvault.title")}</h1><p className="muted">{t("module.docsvault.desc")}</p></header>
      {msg && <div className="banner" role="status">{msg}</div>}
      <div className="row wrap" style={{ gap: 8 }}>
        <input type="search" className="dv-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("dv.search")} aria-label={t("dv.search")} />
        <button type="button" className="btn small primary" onClick={() => { const now = Date.now(); setEdit({ id: `d${now.toString(36)}`, title: "", kind: "md", source: t("dv.note"), text: "", tags: [], added: now, updated: now }); }}>{t("dv.newNote")}</button>
        <button type="button" className="btn small" onClick={() => files.current?.click()}>{t("dv.importFiles")}</button>
        <button type="button" className="btn small" onClick={() => folder.current?.click()}>{t("dv.importFolder")}</button>
        <input ref={files} type="file" multiple hidden onChange={(e) => { void importFiles(e.target.files); e.target.value = ""; }} />
        <input ref={folder} type="file" hidden {...({ webkitdirectory: "", directory: "" } as object)} onChange={(e) => { void importFiles(e.target.files); e.target.value = ""; }} />
      </div>
      {tags.length > 0 && (
        <div className="row wrap" style={{ gap: 6 }}>
          <button type="button" className="aic-chip" aria-pressed={!tag} onClick={() => setTag(null)}>{t("tl.group.all")}</button>
          {tags.map((x) => <button key={x} type="button" className="aic-chip" aria-pressed={tag === x} onClick={() => setTag(tag === x ? null : x)}>#{x}</button>)}
        </div>
      )}
      <div className="dv-layout">
        <ul className="dv-list">
          {docs === null && <li className="muted small">{t("common.loading")}</li>}
          {docs && visible.length === 0 && <li className="muted small">{q ? t("studio.pick.none") : t("dv.empty")}</li>}
          {visible.slice(0, 300).map((d) => {
            const h = hitFor(d.id);
            return (
              <li key={d.id}><button type="button" aria-pressed={sel === d.id} onClick={() => setSel(d.id)}>
                <b>{d.title}</b>
                <span className="small muted">{h ? `${h.line}: ${h.snippet}` : `${d.source} · ${(d.text.length / 1024).toFixed(1)} KB`}</span>
              </button></li>
            );
          })}
          {cheats.length > 0 && <li className="dv-sep small muted">{t("module.cheatsheets.title")}</li>}
          {cheats.map((c, i) => (
            <li key={`c${i}`}><a className="dv-cheat" href={`#/cheatsheets/${c.sheet.id}/${c.section.id}`}><b>{c.sheet.name} · {c.section.title[locale] ?? c.section.title.en}</b><code className="small">{c.entry.code.split("\n")[0].slice(0, 80)}</code></a></li>
          ))}
        </ul>
        <div className="card dv-view">
          {edit ? (
            <>
              <input className="dv-title" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder={t("themes.name")} aria-label={t("themes.name")} />
              <input value={edit.tags.join(", ")} onChange={(e) => setEdit({ ...edit, tags: e.target.value.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 12) })} placeholder={t("dv.tags")} aria-label={t("dv.tags")} />
              <textarea className="mono" rows={18} value={edit.text} onChange={(e) => setEdit({ ...edit, text: e.target.value })} placeholder="# …" />
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="btn primary small" disabled={!edit.title.trim()} onClick={() => void putDoc({ ...edit, title: edit.title.trim(), updated: Date.now() }).then(() => { setSel(edit.id); setEdit(null); reload(); })}>{t("common.save")}</button>
                <button type="button" className="btn small" onClick={() => setEdit(null)}>{t("common.cancel")}</button>
              </div>
            </>
          ) : open ? (
            <>
              <div className="row between wrap">
                <h2>{open.title}</h2>
                <span className="row" style={{ gap: 6 }}>
                  <button type="button" className="btn small" onClick={() => setEdit({ ...open, kind: open.kind === "html" ? "txt" : open.kind })}>{t("themes.edit")}</button>
                  <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(open.text)}>{t("mentor.copy")}</button>
                  <button type="button" className="btn small" onClick={() => setDel(open)}>{t("studio.delete")}</button>
                </span>
              </div>
              <p className="small muted">{open.source}{open.tags.length ? ` · ${open.tags.map((x) => `#${x}`).join(" ")}` : ""} · {new Date(open.updated).toLocaleDateString()}</p>
              <div className="dv-body">{open.kind === "md" ? <Markdownish text={open.text} /> : <pre className={open.kind === "code" ? "mono" : "dv-pre"}>{open.text}</pre>}</div>
            </>
          ) : (
            <p className="muted">{t("dv.pick")}</p>
          )}
        </div>
      </div>
      <ConfirmDialog open={!!del} title={t("dv.deleteTitle")} body={del?.title ?? ""} confirmLabel={t("studio.delete")} cancelLabel={t("common.cancel")} danger
        onConfirm={() => { const d = del; setDel(null); if (d) void deleteDoc(d.id).then(() => { if (sel === d.id) setSel(null); reload(); }); }} onClose={() => setDel(null)} />
    </section>
  );
}
