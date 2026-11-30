import { useMemo } from "react";
import { useProgress } from "../../core/progress/ProgressContext";
import { useLocalState } from "../../core/localState";
import { LESSON_INDEX } from "../../content";
import { HANDBOOKS, chapterKey } from "../../content/handbookIndex";
import { TOPICS } from "./topics";

/** 0..1 completion per topic: lessons + handbook chapters for languages, manual marks for the rest. */
export function useTopicProgress() {
  const { records } = useProgress();
  const [learned, setLearned] = useLocalState<string[]>("cv.knowledge.learned", []);
  const progress = useMemo(() => {
    const done = (key: string) => records.get(key)?.state === "completed";
    const map = new Map<string, number>();
    const completedLessons = LESSON_INDEX.filter((x) => done(x.id)).length;
    for (const tp of TOPICS) {
      if (learned.includes(tp.id)) {
        map.set(tp.id, 1);
        continue;
      }
      if (tp.lang) {
        const lessons = LESSON_INDEX.filter((x) => x.language === tp.lang);
        const chapters = HANDBOOKS[tp.lang]?.chapters ?? [];
        const total = lessons.length + chapters.length;
        const got = lessons.filter((x) => done(x.id)).length + chapters.filter((c) => done(chapterKey(tp.lang!, c.id))).length;
        map.set(tp.id, total ? got / total : 0);
      } else if (tp.id === "basics") map.set(tp.id, Math.min(1, completedLessons / 4));
      else map.set(tp.id, 0);
    }
    return map;
  }, [records, learned]);
  const toggle = (id: string) => setLearned((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  return { progress, learned, toggle };
}
