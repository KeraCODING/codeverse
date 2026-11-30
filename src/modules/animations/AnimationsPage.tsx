import { useRouteParams } from "../../app/router";
import { useI18n } from "../../core/i18n/i18n";
import { useActivity } from "../../core/activity/activity";
import { useContent } from "../../content/useContent";
import { Rich } from "../../ui/CodeBlock";
import { PlayerBar } from "../../ui/player/PlayerBar";
import { useStepPlayer } from "../../ui/player/useStepPlayer";
import { ANIMATIONS } from "./library";
import { AnimationStage } from "./renderers";
import type { Animation } from "./engine";
import "./animations.css";

export default function AnimationsPage() {
  const { t } = useI18n();
  const { tx } = useContent();
  const [id] = useRouteParams();
  const a = ANIMATIONS.find((x) => x.id === id);
  if (a) return <Player key={a.id} a={a} />;
  return (
    <section className="page" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.animations.title")}</h1>
        <p className="muted">{t("animations.intro")}</p>
      </header>
      <ul className="tile-grid">
        {ANIMATIONS.map((x) => (
          <li key={x.id}>
            <a className="tile" href={`#/animations/${x.id}`}>
              <span className="tile-title">{tx(x.title)}</span>
              <span className="tile-desc">{tx(x.summary)}</span>
              <span className="small muted">
                <span className="lab-pill">{t(`animations.kind.${x.kind}`)}</span> · {t("animations.frames", { n: x.frames.length })}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Player({ a }: { a: Animation }) {
  const { t } = useI18n();
  const { tx } = useContent();
  useActivity("animations", a.id, tx(a.title));
  const fast = a.kind === "typing" && a.frames.length > 40;
  const p = useStepPlayer(a.frames.length, fast ? 60 : a.kind === "terminal" ? 260 : 1100);
  const f = a.frames[p.index];
  return (
    <section className="page" aria-labelledby="page-title">
      <nav className="crumbs" aria-label={t("content.breadcrumb")}>
        <a href="#/animations">{t("module.animations.title")}</a> <span aria-hidden="true">/</span> <span>{tx(a.title)}</span>
      </nav>
      <header className="page-head">
        <h1 id="page-title">{tx(a.title)}</h1>
        <p className="muted">
          <Rich text={tx(a.summary)} />
        </p>
      </header>
      <div className="card">
        <AnimationStage a={a} f={f} />
        <PlayerBar p={p} />
        <p className="lab-explain" aria-live="polite">
          <Rich text={tx(f.note)} />
        </p>
        {a.diagram && <p className="small muted">{t("animations.clickNodes")}</p>}
      </div>
    </section>
  );
}
