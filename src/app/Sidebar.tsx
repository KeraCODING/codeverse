import { useLayoutEffect, useRef, useState } from "react";
import { GROUPS, MODULES, type ModuleDef } from "./modules";
import { Icon } from "../ui/Icon";
import { useI18n } from "../core/i18n/i18n";
import { useSettings } from "../core/settings/SettingsContext";
import { resolveTheme, systemPrefersDark } from "../core/theme/theme";
import { openPalette } from "./paletteBus";
import { useFavorites } from "../core/activity/activity";
import { GhostMark } from "../ui/brand/GhostMark";
import { WORK_MODES } from "../core/settings/schema";
import { inMode } from "./workModes";

export function Sidebar({ active }: { active: string }) {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const collapsed = settings.sidebarCollapsed;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ y: number; h: number } | null>(null);
  const [filter, setFilter] = useState("");
  const favs = useFavorites();
  // Collapsed navigation categories, remembered on this computer.
  const [closed, setClosed] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem("gc.nav.closed") ?? "[]") as unknown;
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const toggleGroup = (g: string) =>
    setClosed((prev) => {
      const next = prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g];
      try {
        localStorage.setItem("gc.nav.closed", JSON.stringify(next));
      } catch {
        /* storage blocked */
      }
      return next;
    });
  const q = filter.trim().toLocaleLowerCase();
  const mode = settings.workMode;
  const [modeAnim, setModeAnim] = useState(0);
  // While filtering by text, search every module regardless of the mode.
  const matches = (m: ModuleDef) => (q || m.id === active ? true : inMode(m, mode)) && (!q || `${t(`module.${m.id}.title`)} ${t(`module.${m.id}.desc`)} ${m.id}`.toLocaleLowerCase().includes(q));

  // Warm the module chunk when the pointer or focus reaches the link (skipped in low-resource mode).
  const prefetch = (m: ModuleDef) => {
    if (!settings.lowResourceMode && m.load) void m.load();
  };

  // The active highlight is one element that glides to the current link.
  useLayoutEffect(() => {
    const measure = () => {
      const box = scrollRef.current;
      const link = box?.querySelector<HTMLElement>('.nav-link[aria-current="page"]');
      // Measured against the scroll box (not offsetTop): animated groups can become the offsetParent.
      setIndicator(link && box ? { y: link.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop, h: link.offsetHeight } : null);
    };
    measure();
    const box = scrollRef.current;
    // Folding a category moves the links below it: re-measure when its transition ends.
    box?.addEventListener("transitionend", measure);
    // Width changes (collapse animation, font size) move links: re-measure on resize only.
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    if (scrollRef.current) ro?.observe(scrollRef.current);
    return () => {
      ro?.disconnect();
      box?.removeEventListener("transitionend", measure);
    };
  }, [active, collapsed, settings.fontSize, settings.density, q, favs.length, mode, closed]);

  const dark = resolveTheme(settings.theme, systemPrefersDark()) === "dark";
  const toggleTheme = () => void update({ theme: dark ? "light" : "dark" });

  return (
    <nav className="sidebar" data-collapsed={collapsed} aria-label={t("nav.label")}>
      <div className="sidebar-head">
        {!collapsed && (
          <a className="brand" href="#/dashboard">
            <span className="brand-mark" aria-hidden="true"><GhostMark size={28} /></span>
            <span className="brand-name">GhostCoder</span>
          </a>
        )}
        <button
          type="button"
          className="icon-btn"
          aria-expanded={!collapsed}
          aria-label={collapsed ? t("nav.expand") : t("nav.collapse")}
          title={collapsed ? t("nav.expand") : t("nav.collapse")}
          onClick={() => void update({ sidebarCollapsed: !collapsed })}
        >
          <Icon name="menu" />
        </button>
      </div>
      {!collapsed && (
        <div className="nav-filter-wrap">
          <input
            className="nav-filter"
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") (setFilter(""), e.currentTarget.blur());
              if (e.key === "Enter") {
                const first = MODULES.find((m) => !m.hidden && matches(m));
                if (first) (location.hash = `#/${first.id}`, setFilter(""));
              }
            }}
            placeholder={`${t("nav.filter")}  /`}
            aria-label={t("nav.filter")}
          />
        </div>
      )}
      {!collapsed && (
        <div className="mode-switch" role="group" aria-label={t("mode.label")}>
          <span className="mode-thumb" aria-hidden="true" style={{ transform: `translateX(${WORK_MODES.indexOf(mode) * 100}%)` }} />
          {WORK_MODES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              title={t(`mode.${m}.hint`)}
              onClick={() => {
                if (m === mode) return;
                setModeAnim((n) => n + 1);
                void update({ workMode: m });
              }}
            >
              {t(`mode.${m}`)}
            </button>
          ))}
        </div>
      )}
      <div className={`sidebar-scroll${modeAnim ? " nav-mode-anim" : ""}`} key={modeAnim} ref={scrollRef}>
        {!collapsed && !q && favs.length > 0 && (
          <div className="nav-group" role="group" aria-label={t("nav.favorites")}>
            <div className="nav-group-title">★ {t("nav.favorites")}</div>
            <ul>
              {favs.slice(0, 8).map((f) => (
                <li key={f.href}>
                  <a href={f.href} className="nav-link nav-fav" title={f.title}>
                    <span aria-hidden="true">★</span>
                    <span className="nav-text">{f.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        {indicator && <span className="nav-indicator" aria-hidden="true" style={{ transform: `translateY(${indicator.y}px)`, height: indicator.h }} />}
        {GROUPS.filter((g) => MODULES.some((m) => m.group === g && !m.hidden && matches(m))).map((g) => {
          // A category with the open page, or while filtering, is never folded.
          const shut = !collapsed && !q && closed.includes(g) && !MODULES.some((m) => m.group === g && m.id === active);
          return (
          <div className="nav-group" key={g} role="group" aria-label={t(`nav.group.${g}`)} data-closed={shut}>
            {!collapsed && (
              <div className="nav-group-title">
                <button type="button" className="nav-group-toggle" aria-expanded={!shut} onClick={() => toggleGroup(g)}>
                  <span>{t(`nav.group.${g}`)}</span>
                  <svg className="chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>
              </div>
            )}
            <div className="nav-group-body" inert={shut || undefined}>
            <ul>
              {MODULES.filter((m) => m.group === g && !m.hidden && matches(m)).map((m) => {
                const label = t(`module.${m.id}.title`);
                return (
                  <li key={m.id}>
                    <a
                      href={`#/${m.id}`}
                      className="nav-link"
                      aria-current={active === m.id ? "page" : undefined}
                      title={m.status !== "done" ? `${label} — ${t("status.notStarted")}` : collapsed ? label : undefined}
                      data-soon={m.status !== "done" || undefined}
                      onPointerEnter={() => prefetch(m)}
                      onFocus={() => prefetch(m)}
                    >
                      <Icon name={m.icon} />
                      {collapsed ? <span className="sr-only">{label}</span> : <span className="nav-text">{label}</span>}
                      {m.status !== "done" && <span className="sr-only">({t("status.notStarted")})</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
            </div>
          </div>
          );
        })}
      </div>
      <div className="sidebar-foot">
        <button type="button" className={`foot-btn${collapsed ? " icon-only" : ""}`} onClick={openPalette} title={`${t("palette.open")} (Ctrl+K)`} aria-label={t("palette.open")}>
          <Icon name="search" />
          {!collapsed && (
            <>
              <span className="label">{t("palette.open")}</span>
              <kbd>Ctrl K</kbd>
            </>
          )}
        </button>
        <button type="button" className="foot-btn icon-only" onClick={toggleTheme} aria-label={dark ? t("palette.lightTheme") : t("palette.darkTheme")} title={dark ? t("palette.lightTheme") : t("palette.darkTheme")}>
          <Icon name={dark ? "sun" : "moon"} />
        </button>
      </div>
    </nav>
  );
}

export { GhostMark };
