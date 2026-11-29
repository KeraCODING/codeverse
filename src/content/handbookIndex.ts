import type { Handbook } from "./types";

// Every language handbook ("dərslik") lives in ./handbooks/<language-id>.ts. This module is only
// imported by lazy pages (language page, all-lessons page, search), so startup stays small.
const MODULES = import.meta.glob<Handbook>("./handbooks/*.ts", { import: "default", eager: true });

export const HANDBOOKS: Record<string, Handbook> = Object.fromEntries(Object.values(MODULES).map((h) => [h.language, h]));

export const handbookFor = (language: string): Handbook | undefined => HANDBOOKS[language];

/** Progress id used for "I've read this chapter". */
export const chapterKey = (language: string, chapterId: string) => `hb:${language}:${chapterId}`;
