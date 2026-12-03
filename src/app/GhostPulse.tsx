// Ghost Pulse: the mascot reacts to REAL activity from the event bus — AI answering, a build or
// test running, success, failure, saving code. It never animates for something that is not
// happening. Turned off in Settings (mascot animations) or with "No animations".
import { useEffect, useRef, useState } from "react";
import { onEvent, type GhostEvent } from "../core/events/bus";
import { useI18n } from "../core/i18n/i18n";
import { useSettings } from "../core/settings/SettingsContext";
import { GhostMark } from "../ui/brand/GhostMark";

export type PulseState = "idle" | "ai" | "build" | "test" | "coding" | "success" | "error";

/** Pure state transition, so it can be tested: which state an event puts the ghost in. */
export function nextPulse(e: GhostEvent): PulseState | null {
  switch (e.type) {
    case "ai.start": return "ai";
    case "build.start": return "build";
    case "test.start": return "test";
    case "build.ok": case "test.ok": case "git.commit": case "project.create": return "success";
    case "build.fail": case "test.fail": case "ai.error": return "error";
    case "file.save": return "coding";
    case "ai.done": case "build.cancel": return "idle";
    default: return null;
  }
}
const TRANSIENT: Partial<Record<PulseState, number>> = { success: 2600, error: 3200, coding: 1600 };

export function GhostPulse({ onClick }: { onClick?: () => void }) {
  const { t } = useI18n();
  const { settings } = useSettings();
  const [state, setState] = useState<PulseState>("idle");
  const [label, setLabel] = useState("");
  const busy = useRef<PulseState | null>(null);
  const timer = useRef<number>(0);
  useEffect(
    () =>
      onEvent((e) => {
        const s = nextPulse(e);
        if (!s) return;
        window.clearTimeout(timer.current);
        if (s === "ai" || s === "build" || s === "test") busy.current = s;
        else if (s === "idle" || s === "success" || s === "error") busy.current = null;
        setState(s);
        setLabel(e.title);
        const ms = TRANSIENT[s];
        if (ms) timer.current = window.setTimeout(() => setState(busy.current ?? "idle"), ms);
      }),
    [],
  );
  const off = !settings.ghostPulse;
  return (
    <button type="button" className="ghost-pulse top-btn" data-state={off ? "idle" : state} data-off={off} onClick={onClick} title={`${t(`pulse.${state}`)}${label && state !== "idle" ? ` · ${label}` : ""}`} aria-label={t(`pulse.${state}`)}>
      <span className="gp-ring" aria-hidden="true" />
      <GhostMark size={24} />
    </button>
  );
}
