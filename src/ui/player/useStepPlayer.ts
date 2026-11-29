import { useCallback, useEffect, useRef, useState } from "react";

export const SPEEDS = [0.25, 0.5, 1, 2, 4] as const;

export interface StepPlayer {
  index: number;
  total: number;
  playing: boolean;
  speed: number;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  reset: () => void;
  seek: (i: number) => void;
  setSpeed: (s: number) => void;
}

/**
 * Drives any step-based visualisation: play / pause / resume / reset / step / speed.
 * `baseMs` is the delay between steps at 1× speed. Reduced-motion users still get every step;
 * only the automatic timing changes with the speed setting.
 */
export function useStepPlayer(total: number, baseMs = 700): StepPlayer {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = Math.max(0, total - 1);
  const totalRef = useRef(total);

  // A new animation (different length) starts from the beginning.
  useEffect(() => {
    if (totalRef.current !== total) {
      totalRef.current = total;
      setIndex(0);
      setPlaying(false);
    }
  }, [total]);

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setIndex((i) => Math.min(i + 1, last)), baseMs / speed);
    return () => clearTimeout(id);
  }, [playing, index, last, speed, baseMs]);

  const play = useCallback(() => {
    setIndex((i) => (i >= last ? 0 : i));
    setPlaying(true);
  }, [last]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, play, pause]);
  const next = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.min(i + 1, last));
  }, [last]);
  const prev = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);
  const seek = useCallback((i: number) => setIndex(Math.max(0, Math.min(last, i))), [last]);

  return { index: Math.min(index, last), total, playing, speed, atEnd: index >= last, play, pause, toggle, next, prev, reset, seek, setSpeed };
}
