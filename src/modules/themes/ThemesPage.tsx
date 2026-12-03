// Ghost Theme Creator: presets, live preview, save / duplicate / rename / delete, import / export.
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useSettings } from "../../core/settings/SettingsContext";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { PRESETS, activeThemeId, applyActiveTheme, applyTheme, loadThemes, sanitizeTheme, saveThemes, setActiveTheme, type CustomTheme, type ThemeVars } from "./engine";
import "./themes.css";

const COLORS: (keyof ThemeVars)[] = ["bg", "sidebar", "card", "editorBg", "text", "text2", "accent", "accent2", "border"];
const RANGES: [keyof ThemeVars, number, number][] = [["glow", 0, 100], ["borderGlow", 0, 60], ["glass", 30, 100], ["radius", 0, 24]];

export default function ThemesPage() {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const [mine, setMine] = useState<CustomTheme[]>(loadThemes);
  const [active, setActive] = useState<string | null>(activeThemeId);
  const [edit, setEdit] = useState<CustomTheme | null>(null);
  const [del, setDel] = useState<CustomTheme | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const all = [...PRESETS, ...mine];

  // Live preview while editing; leaving the editor restores the saved theme.
  useEffect(() => {
    if (edit) applyTheme(edit);
    return () => applyActiveTheme();
  }, [edit]);

  const persist = (list: CustomTheme[]) => (setMine(list), saveThemes(list));
  const use = (id: string | null) => (setActive(id), setActiveTheme(id));
  const save = () => {
    if (!edit) return;
    const t2 = edit.builtin ? { ...edit, id: `u${Date.now().toString(36)}`, builtin: false, name: `${edit.name} *` } : edit;
    persist([...mine.filter((m) => m.id !== t2.id), t2]);
    setEdit(null);
    use(t2.id);
  };
  const exportTheme = (th: CustomTheme) => {
    const blob = new Blob([JSON.stringify({ name: th.name, base: th.base, vars: th.vars }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${th.name.replace(/[^\w-]+/g, "-")}.ghosttheme.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.themes.title")}</h1><p className="muted">{t("module.themes.desc")}</p></header>
      {msg && <div className="banner" role="status">{msg}</div>}
      <div className="row wrap" style={{ gap: 8 }}>
        <button type="button" className="btn small" aria-pressed={!active} onClick={() => use(null)}>{t("themes.useBuiltin")}</button>
        <button type="button" className="btn small" onClick={() => file.current?.click()}>{t("themes.import")}</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          void f.text().then((txt) => {
            let parsed: unknown = null;
            try { parsed = JSON.parse(txt); } catch { /* invalid */ }
            const th = sanitizeTheme(parsed);
            if (!th) return setMsg(t("themes.invalid"));
            persist([...mine, th]);
            setMsg(t("themes.imported", { name: th.name }));
          });
          e.target.value = "";
        }} />
      </div>
      <div className="th-grid">
        {all.map((th) => (
          <div key={th.id} className="th-card tile" data-active={active === th.id} style={{ background: th.vars.bg, color: th.vars.text, borderColor: active === th.id ? th.vars.accent : th.vars.border }}>
            <div className="th-preview" style={{ background: th.vars.card, borderColor: th.vars.border, borderRadius: th.vars.radius }}>
              <span style={{ background: th.vars.accent }} /><span style={{ background: th.vars.accent2 }} /><i style={{ color: th.vars.text2 }}>Aa</i>
            </div>
            <b>{th.name}</b>
            <div className="row wrap" style={{ gap: 4 }}>
              <button type="button" className="btn small" onClick={() => use(th.id)}>{active === th.id ? "✓" : t("themes.apply")}</button>
              <button type="button" className="btn small" onClick={() => setEdit({ ...th, vars: { ...th.vars } })}>{th.builtin ? t("themes.duplicate") : t("themes.edit")}</button>
              {!th.builtin && <button type="button" className="btn small" onClick={() => setEdit({ ...th, id: `u${Date.now().toString(36)}`, name: `${th.name} 2` })}>{t("themes.duplicate")}</button>}
              <button type="button" className="btn small" onClick={() => exportTheme(th)}>{t("themes.export")}</button>
              {!th.builtin && <button type="button" className="btn small" onClick={() => setDel(th)}>{t("studio.delete")}</button>}
            </div>
          </div>
        ))}
      </div>

      {edit && (
        <div className="card th-editor">
          <div className="row between wrap"><h2>{t("themes.editor")}</h2><span className="small muted">{t("themes.previewNote")}</span></div>
          <label className="field"><span>{t("themes.name")}</span><input value={edit.name} maxLength={60} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></label>
          <div className="th-fields">
            {COLORS.map((k) => (
              <label key={k} className="th-color"><input type="color" value={edit.vars[k] as string} onChange={(e) => setEdit({ ...edit, vars: { ...edit.vars, [k]: e.target.value } })} /><span>{t(`themes.var.${k}`)}</span></label>
            ))}
          </div>
          <div className="th-fields">
            {RANGES.map(([k, lo, hi]) => (
              <label key={k} className="field"><span>{t(`themes.var.${k}`)}: {edit.vars[k]}</span><input type="range" min={lo} max={hi} value={edit.vars[k] as number} onChange={(e) => setEdit({ ...edit, vars: { ...edit.vars, [k]: +e.target.value } })} /></label>
            ))}
            <label className="field"><span>{t("themes.base")}</span><select value={edit.base} onChange={(e) => setEdit({ ...edit, base: e.target.value as "dark" | "light" })}><option value="dark">{t("theme.dark")}</option><option value="light">{t("theme.light")}</option></select></label>
          </div>
          <h3 className="small">{t("themes.linked")}</h3>
          <div className="th-fields">
            <label className="field"><span>{t("settings.coderain.opacity")}: {settings.codeRainOpacity}%</span><input type="range" min={5} max={60} value={settings.codeRainOpacity} onChange={(e) => void update({ codeRainOpacity: +e.target.value })} /></label>
            <label className="field"><span>{t("settings.coderain.speed")}: {settings.codeRainSpeed}</span><input type="range" min={1} max={10} value={settings.codeRainSpeed} onChange={(e) => void update({ codeRainSpeed: +e.target.value })} /></label>
            <label className="field"><span>{t("settings.appearance.motion")}</span><select value={settings.motion} onChange={(e) => void update({ motion: e.target.value as typeof settings.motion })}>{(["full", "balanced", "reduced", "none"] as const).map((m) => <option key={m} value={m}>{t(`motion.${m}`)}</option>)}</select></label>
          </div>
          <div className="row" style={{ gap: 8 }}>
            <button type="button" className="btn primary" disabled={!edit.name.trim()} onClick={save}>{t("themes.save")}</button>
            <button type="button" className="btn" onClick={() => setEdit(null)}>{t("common.cancel")}</button>
          </div>
        </div>
      )}
      <ConfirmDialog open={!!del} title={t("themes.deleteTitle")} body={del?.name ?? ""} confirmLabel={t("studio.delete")} cancelLabel={t("common.cancel")} danger
        onConfirm={() => { const d = del; setDel(null); if (d) { persist(mine.filter((m) => m.id !== d.id)); if (active === d.id) use(null); } }} onClose={() => setDel(null)} />
    </section>
  );
}
