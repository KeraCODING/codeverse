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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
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

  return (
    <div className="shell">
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
          <div className="page-enter" key={id}>
            {Comp ? <Comp /> : <ModuleStatusPage id={id} />}
          </div>
        </Suspense>
      </main>
      {paletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette onClose={() => setPaletteOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
