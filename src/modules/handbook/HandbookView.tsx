import { useEffect, useRef } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { useProgress } from "../../core/progress/ProgressContext";
import { chapterKey, handbookFor } from "../../content/handbookIndex";
import type { LanguageInfo } from "../../content/types";
import { Untranslated, useContent } from "../../content/useContent";
import { CodeBlock, Rich } from "../../ui/CodeBlock";
import { Icon } from "../../ui/Icon";

/**
 * A language handbook on one page: the full chapter list first (with read state), then every
 * chapter with its plain-words explanation, key points as a list, a code example and its output.
 * `#/languages/<lang>/handbook/<chapter>` scrolls straight to that chapter (used by search).
 */
export default function HandbookView({ lang, chapterId }: { lang: LanguageInfo; chapterId?: string }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const { records, markChapterRead } = useProgress();
  const hb = handbookFor(lang.id);
  const refs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    if (!chapterId) return;
    refs.current.get(chapterId)?.scrollIntoView({ block: "start" });
  }, [chapterId]);

  if (!hb) return <p className="muted">{t("content.notFound")}</p>;
  const read = hb.chapters.filter((c) => records.get(chapterKey(lang.id, c.id))?.state === "completed").length;
  const jump = (id: string) => refs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section className="page handbook" aria-labelledby="page-title">
      <nav className="crumbs" aria-label={t("content.breadcrumb")}>
        <a href="#/languages">{t("module.languages.title")}</a> <span aria-hidden="true">/</span> <a href={`#/languages/${lang.id}`}>{lang.name}</a>{" "}
        <span aria-hidden="true">/</span> <span>{t("handbook.title")}</span>
      </nav>
      <header className="page-head">
        <h1 id="page-title">{t("handbook.heading", { lang: lang.name })}</h1>
        <p className="muted">
          {tx(hb.intro)} <Untranslated text={hb.intro} />
        </p>
        <p className="small">{t("handbook.progress", { read, total: hb.chapters.length })}</p>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={hb.chapters.length} aria-valuenow={read} aria-label={t("handbook.progressLabel")}>
          <span style={{ width: `${Math.round((read / hb.chapters.length) * 100)}%` }} />
        </div>
      </header>

      <nav className="card hb-toc" aria-label={t("handbook.contents")}>
        <h2>{t("handbook.contents")}</h2>
        <ol>
          {hb.chapters.map((c, i) => {
            const done = records.get(chapterKey(lang.id, c.id))?.state === "completed";
            return (
              <li key={c.id}>
                <button type="button" className="hb-toc-item" onClick={() => jump(c.id)}>
                  <span className={`lesson-dot ${done ? "completed" : ""}`} aria-hidden="true">{done ? <Icon name="check" size={14} /> : i + 1}</span>
                  <span className="hb-toc-title">{tx(c.title)}</span>
                  {done && <span className="sr-only">({t("handbook.read")})</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {hb.chapters.map((c, i) => {
        const key = chapterKey(lang.id, c.id);
        const done = records.get(key)?.state === "completed";
        return (
          <article
            key={c.id}
            className="card hb-chapter"
            aria-labelledby={`hb-${c.id}`}
            ref={(el) => {
              if (el) refs.current.set(c.id, el);
              else refs.current.delete(c.id);
            }}
          >
            <h2 id={`hb-${c.id}`}>
              <span className="hb-num">{i + 1}</span> {tx(c.title)}
            </h2>
            <aside className="simple-box">
              <h3><Icon name="spark" /> {t("lesson.simple")}</h3>
              <p><Rich text={tx(c.simple)} /></p>
            </aside>
            <h3>{t("handbook.keyPoints")}</h3>
            <ul className="hb-points">
              {c.points.map((p, j) => (
                <li key={j}><Rich text={tx(p)} /></li>
              ))}
            </ul>
            <h3>{t("handbook.example")}</h3>
            <CodeBlock code={c.code} lang={hb.codeLang} label={`${lang.name}: ${tx(c.title)}`} />
            {c.output !== undefined && (
              <div className="console hb-output">
                <div className="console-head small">{t("lesson.output")}</div>
                <pre>{c.output}</pre>
              </div>
            )}
            {c.tip && (
              <p className="hb-tip">
                <Icon name="alert" /> <Rich text={tx(c.tip)} />
              </p>
            )}
            <div className="row between wrap">
              <button type="button" className={`btn${done ? "" : " primary"}`} onClick={() => markChapterRead(key)} disabled={done} aria-pressed={done}>
                <Icon name="check" /> {done ? t("handbook.read") : t("handbook.markRead")}
              </button>
              {i + 1 < hb.chapters.length && (
                <button type="button" className="btn" onClick={() => jump(hb.chapters[i + 1].id)}>
                  {t("handbook.next")}: {tx(hb.chapters[i + 1].title)} <Icon name="arrow" />
                </button>
              )}
            </div>
          </article>
        );
      })}
      <p className="small">
        {t("handbook.sourceNote")}{" "}
        <a className="link" href={lang.docs.url} target="_blank" rel="noreferrer noopener">{lang.docs.title} ↗</a>
      </p>
    </section>
  );
}
