import type { L } from "../../content/types";
import type { Frame } from "./types";

export const n = (az: string, en: string, tr?: string, ru?: string): L => ({ az, en, ...(tr ? { tr } : {}), ...(ru ? { ru } : {}) });

/** Collects frames and keeps the comparison / operation counters. */
export class Rec {
  frames: Frame[] = [];
  cmp = 0;
  ops = 0;
  push(f: Omit<Frame, "cmp" | "ops">) {
    this.frames.push({ ...f, cmp: this.cmp, ops: this.ops, arr: f.arr ? [...f.arr] : undefined });
  }
}

export function sortedMarks(from: number, to: number): Record<number, "sorted"> {
  const m: Record<number, "sorted"> = {};
  for (let i = from; i <= to; i++) m[i] = "sorted";
  return m;
}
