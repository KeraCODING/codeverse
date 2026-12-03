import { matches } from "../core/shortcuts";
import { installBlackbox } from "../core/blackbox";

installBlackbox();
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from "react";
import { Sidebar } from "./Sidebar";
import { findModule, MODULES } from "./modules";
import { currentRoute, useRoute } from "./router";
import { ModuleStatusPage } from "../modules/status/ModuleStatusPage";
import { useI18n } from "../core/i18n/i18n";
import { useSettings } from "../core/settings/SettingsContext";
import { useStudyTracker } from "../core/study/useStudy";
import { onPaletteOpen, openPalette } from "./paletteBus";
import { TopBar } from "./TopBar";
import { BrandLoader } from "../ui/brand/GhostMark";
import { CodeRain } from "../ui/fx/CodeRain";
import { intensityFor } from "../ui/fx/rainConfig";
import { installPointerEffects, installReveal } from "../ui/fx/interactions";
import { motionLevel, resolveTheme, systemPrefersDark } from "../core/theme/theme";
import { GhostMentor } from "../modules/mentor/GhostMentor";
import { toggleMentor } from "../modules/mentor/store";
import { Onboarding } from "./Onboarding";
import { BackgroundJobs } from "./BackgroundJobs";

// Scroll position per module for this session, restored when you come back to a section.
const scrollMemory = new Map<string, number>();

const CommandPalette = lazy(() => import("./CommandPalette"));

// React.lazy wrappers are created once per module, on first visit only.
const lazyCache = new Map<string, LazyExoticComponent<ComponentType>>();
function lazyFor(id: string) {
  let c = lazyCache.get(id);
  const m = findModule(id);
  if (!c && m?.load) {
    c = lazy(m.load);
    lazyCache.set(id, c);
  }
  return c;
}

export function startRoute(startPage: string): string {
  if (startPage !== "last") return startPage;
  try {
    const last = localStorage.getItem("cv.last");
    if (last && findModule(last)) return last;
  } catch {
    /* ignore */
  }
  return "dashboard";
}

export function Shell({ storageWarning }: { storageWarning?: string }) {
  const { settings, logActivity, storage } = useSettings();
  const { t } = useI18n();
  useStudyTracker(storage, settings.recordActivity);
  const route = useRoute(startRoute(settings.startPage));
  const known = MODULES.some((m) => m.id === route);
  const id = known ? route : "dashboard";
  const mainRef = useRef<HTMLElement>(null);
  const prevId = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem("cv.last", id);
    } catch {
      /* ignore */
    }
    document.title = `${t(`module.${id}.title`)} · GhostCoder`;
    // Log real navigations only: not the initial page, not StrictMode's repeated effect run.
    const prev = prevId.current;
    prevId.current = id;
    if (prev === null || prev === id) return;
    logActivity("moduleOpened", id);
    mainRef.current?.focus({ preventScroll: true });
  }, [id, t, logActivity]);

  // Ctrl+K / ⌘K opens Universal Search from anywhere (a key listener, not polling).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (matches(e, "mentor")) {
        e.preventDefault();
        toggleMentor();
        return;
      }
      if (matches(e, "palette")) {
        e.preventDefault();
        if (currentRoute() === "search") document.querySelector<HTMLInputElement>(".search-input.big")?.focus();
        else openPalette();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const [paletteOpen, setPaletteOpen] = useState(false);
  useEffect(() => onPaletteOpen(() => setPaletteOpen(true)), []);

  const Comp = lazyFor(id);
  const motion = motionLevel(settings);
  const motionRef = useRef(motion);
  motionRef.current = motion;

  // Direction-aware page transition: forward in the module order slides in from the right.
  const order = useRef<string | null>(null);
  const dir = (() => {
    const prev = order.current;
    if (!prev || prev === id) return "none";
    return MODULES.findIndex((m) => m.id === id) >= MODULES.findIndex((m) => m.id === prev) ? "fwd" : "back";
  })();
  useEffect(() => {
    order.current = id;
  }, [id]);

  // Remember and restore the scroll position of each section.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const saved = scrollMemory.get(id) ?? 0;
    let tries = 0;
    let raf = 0;
    // Lazy pages grow over a few frames: retry until the saved offset fits (max ~0.5 s).
    const restore = () => {
      if (main.scrollHeight - main.clientHeight >= saved || tries++ > 30) main.scrollTop = saved;
      else raf = requestAnimationFrame(restore);
    };
    restore();
    const onScroll = () => scrollMemory.set(id, main.scrollTop);
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      main.removeEventListener("scroll", onScroll);
    };
  }, [id]);

  // Pointer light/tilt and viewport reveals, installed once for the whole app.
  useEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const offPointer = installPointerEffects(document.body, () => motionRef.current);
    const offReveal = installReveal(main, () => motionRef.current === "full" || motionRef.current === "balanced");
    return () => {
      offPointer();
      offReveal();
    };
  }, []);

  const light = resolveTheme(settings.theme, systemPrefersDark()) === "light";

  return (
    <div className="shell">
      <CodeRain
        enabled={settings.codeRain && !settings.lowResourceMode}
        intensity={intensityFor(id, settings.workMode)}
        opacity={settings.codeRainOpacity}
        speed={settings.codeRainSpeed}
        density={settings.codeRainDensity}
        color={settings.codeRainColor}
        glow={settings.codeRainGlow}
        style={settings.codeRainStyle}
        motion={motion}
        light={light}
        custom={settings.codeRainCustom}
      />
      <a className="skip-link" href="#main">
        {t("nav.skip")}
      </a>
      <Sidebar active={id} />
      <main id="main" ref={mainRef} tabIndex={-1} className="main">
        {storageWarning && (
          <div className="banner warn" role="status">
            {t("storage.memoryFallback")}
          </div>
        )}
        <TopBar moduleId={id} />
        {/* The boundary stays mounted across pages, so a transition can keep the old page visible. */}
        <Suspense fallback={<BrandLoader label={t("common.loading")} />}>
          <div className="page-enter" data-dir={dir} key={id}>
            {Comp ? <Comp /> : <ModuleStatusPage id={id} />}
          </div>
        </Suspense>
      </main>
      <GhostMentor where={t(`module.${id}.title`)} />
      <Onboarding />
      <BackgroundJobs />
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette onClose={() => setPaletteOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
