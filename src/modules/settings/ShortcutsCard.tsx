// Shortcut editor: click a shortcut, press the new keys. Conflicts are shown and must be resolved
// before saving; every shortcut can be reset to its default.
import { useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { FIXED_EDITOR_KEYS, SHORTCUTS, comboFromEvent, comboOf, conflicts, resetShortcuts, setCombo, useShortcuts } from "../../core/shortcuts";

export function ShortcutsCard() {
  const { t } = useI18n();
  useShortcuts();
  const [rec, setRec] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!rec) return;
    const on = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === "Escape") return setRec(null), setPending(null);
      const c = comboFromEvent(e);
      if (c) setPending(c);
    };
    addEventListener("keydown", on, true);
    return () => removeEventListener("keydown", on, true);
  }, [rec]);

  const clash = rec && pending ? conflicts(rec, pending) : [];
  const list = SHORTCUTS.filter((s) => !q || t(`sc.${s.id}`).toLowerCase().includes(q.toLowerCase()) || comboOf(s.id).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="card section" id="s-shortcuts">
      <div className="row between wrap">
        <h2>{t("settings.shortcuts.title")}</h2>
        <button type="button" className="btn small" onClick={() => (resetShortcuts(), setRec(null))}>{t("sc.resetAll")}</button>
      </div>
      <p className="muted small">{t("sc.intro")}</p>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("sc.filter")} aria-label={t("sc.filter")} />
      <table className="lab-table sc-table">
        <tbody>
          {list.map((s) => (
            <tr key={s.id}>
              <td>{t(`sc.${s.id}`)} <span className="small muted">· {t(`sc.scope.${s.scope}`)}</span></td>
              <td>
                {rec === s.id ? (
                  <span className="row wrap" style={{ gap: 6 }}>
                    <kbd className="sc-rec">{pending ?? t("sc.press")}</kbd>
                    {clash.length > 0 && <span className="small st-warn">{t("sc.conflict", { names: clash.map((c) => t(`sc.${c}`)).join(", ") })}</span>}
                    <button type="button" className="btn small primary" disabled={!pending || clash.length > 0} onClick={() => { if (pending) setCombo(s.id, pending); setRec(null); setPending(null); }}>{t("common.save")}</button>
                    <button type="button" className="btn small" onClick={() => { setCombo(s.id, ""); setRec(null); setPending(null); }}>{t("sc.disable")}</button>
                    <button type="button" className="btn small" onClick={() => { setRec(null); setPending(null); }}>{t("common.cancel")}</button>
                  </span>
                ) : (
                  <span className="row wrap" style={{ gap: 6 }}>
                    <button type="button" className="btn small" onClick={() => (setRec(s.id), setPending(null))}><kbd>{comboOf(s.id) || "—"}</kbd></button>
                    {comboOf(s.id) !== s.combo && <button type="button" className="linklike small" onClick={() => setCombo(s.id, s.combo)}>{t("sc.reset")} ({s.combo})</button>}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3 className="small">{t("sc.fixed")}</h3>
      <table className="lab-table sc-table">
        <tbody>{FIXED_EDITOR_KEYS.map(([k, d]) => <tr key={k}><td>{t(d)}</td><td><kbd>{k}</kbd></td></tr>)}</tbody>
      </table>
      <p className="small muted">{t("sc.globalNote")}</p>
    </div>
  );
}
