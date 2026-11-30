import type { KeyboardEvent } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { SPEEDS, type StepPlayer } from "./useStepPlayer";

/** Standard controls for every animation: play/pause/resume, step back/forward, reset, speed, scrubber. */
export function PlayerBar({ p, label }: { p: StepPlayer; label?: string }) {
  const { t } = useI18n();
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") (e.preventDefault(), p.next());
    else if (e.key === "ArrowLeft") (e.preventDefault(), p.prev());
  };
  const playLabel = p.playing ? t("player.pause") : p.index > 0 && !p.atEnd ? t("player.resume") : t("player.play");
  return (
    <div className="player-bar" role="group" aria-label={label ?? t("player.controls")} onKeyDown={onKey}>
      <button type="button" className="btn primary" onClick={p.toggle} aria-pressed={p.playing}>
        {p.playing ? "❚❚" : "▶"} {playLabel}
      </button>
      <button type="button" className="btn" onClick={p.prev} disabled={p.index === 0} aria-label={t("player.prev")} title={t("player.prev")}>
        ◀
      </button>
      <button type="button" className="btn" onClick={p.next} disabled={p.atEnd} aria-label={t("player.next")} title={t("player.next")}>
        ▶▶
      </button>
      <button type="button" className="btn" onClick={p.reset} disabled={p.index === 0 && !p.playing}>
        ↺ {t("player.reset")}
      </button>
      <label className="player-speed small">
        {t("player.speed")}
        <select value={p.speed} onChange={(e) => p.setSpeed(Number(e.target.value))}>
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
      <input
        className="player-scrub"
        type="range"
        min={0}
        max={Math.max(0, p.total - 1)}
        value={p.index}
        onChange={(e) => p.seek(Number(e.target.value))}
        aria-label={t("player.position")}
      />
      <span className="small muted player-count" aria-live="polite">
        {t("player.step", { n: p.index + 1, total: p.total })}
      </span>
    </div>
  );
}
