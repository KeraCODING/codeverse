import { useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { emit } from "../../core/events/bus";
import { TEMPLATES, createProject, errorText, isMobile, mobileProjectsDir, pickFolder } from "./api";

export function NewProject({ onCreated }: { onCreated?: () => void }) {
  const { t } = useI18n();
  const [tpl, setTpl] = useState<string>(TEMPLATES[0]);
  const [name, setName] = useState("");
  const [parent, setParent] = useState<string | null>(null);
  // On a phone every project lives in GhostCoder's own storage folder.
  useEffect(() => {
    if (isMobile()) void mobileProjectsDir().then(setParent, () => {});
  }, []);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const create = async () => {
    if (!parent || !name.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const w = await createProject(parent, name.trim(), tpl);
      emit("project.create", w.name, { project: w.name, detail: `${tpl} · ${w.root}` });
      onCreated?.();
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card st-new">
      <h2>{t("factory.newProject")}</h2>
      <div className="st-templates" role="radiogroup" aria-label={t("factory.template")}>
        {TEMPLATES.map((x) => (
          <button key={x} type="button" role="radio" aria-checked={tpl === x} className="st-tpl tile" onClick={() => setTpl(x)}>
            <b>{t(`factory.tpl.${x}`)}</b>
            <span className="small muted">{t(`factory.tpl.${x}.desc`)}</span>
          </button>
        ))}
      </div>
      <label className="field">
        <span>{t("factory.name")}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my-app" maxLength={80} />
      </label>
      <div className="row wrap" style={{ gap: 8, alignItems: "center" }}>
        {!isMobile() && <button type="button" className="btn" onClick={() => void pickFolder(t("factory.parent")).then((d) => d && setParent(d))}>{t("factory.parent")}</button>}
        <span className="small muted">{parent ?? t("factory.parentNone")}</span>
      </div>
      <button type="button" className="btn primary" style={{ marginTop: 12 }} disabled={busy || !parent || !name.trim()} onClick={() => void create()}>{t("factory.create")}</button>
      {err && <p className="small st-warn">{err}</p>}
      <p className="small muted">{t("factory.newNote")}</p>
    </div>
  );
}
