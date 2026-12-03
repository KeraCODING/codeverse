// First-run tour: shown once, skippable, can be replayed from Settings.
import { useEffect, useState } from "react";
import { useI18n } from "../core/i18n/i18n";
import { GhostHero } from "../ui/brand/GhostMark";

const KEY = "gc.onboarding.done";
const STEPS = ["welcome", "modes", "studio", "mentor", "palette", "personal"] as const;
export const replayOnboarding = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* blocked */
  }
  window.dispatchEvent(new Event("gc-onboarding"));
};

export function Onboarding() {
  const { t } = useI18n();
  const [open, setOpen] = useState(() => {
    try {
      return !localStorage.getItem(KEY) && !location.hash.startsWith("#/hud");
    } catch {
      return false;
    }
  });
  const [i, setI] = useState(0);
  useEffect(() => {
    const on = () => (setI(0), setOpen(true));
    window.addEventListener("gc-onboarding", on);
    return () => window.removeEventListener("gc-onboarding", on);
  }, []);
  if (!open) return null;
  const done = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* blocked */
    }
    setOpen(false);
  };
  const s = STEPS[i];
  return (
    <div className="dialog-backdrop onb-backdrop" role="presentation">
      <div className="dialog onb" role="dialog" aria-modal="true" aria-labelledby="onb-t">
        {i === 0 && <GhostHero size={120} />}
        <div className="onb-dots" aria-hidden="true">{STEPS.map((x, k) => <span key={x} data-on={k === i} />)}</div>
        <h2 id="onb-t">{t(`onb.${s}.title`)}</h2>
        <p>{t(`onb.${s}.body`)}</p>
        <div className="row between">
          <button type="button" className="btn" onClick={done}>{t("onb.skip")}</button>
          <span className="row" style={{ gap: 8 }}>
            {i > 0 && <button type="button" className="btn" onClick={() => setI(i - 1)}>{t("onb.back")}</button>}
            <button type="button" className="btn primary" autoFocus onClick={() => (i === STEPS.length - 1 ? done() : setI(i + 1))}>{i === STEPS.length - 1 ? t("onb.start") : t("onb.next")}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
