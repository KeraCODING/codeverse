import { useLayoutEffect, useRef, useState } from "react";
import { GROUPS, MODULES, type ModuleDef } from "./modules";
import { Icon } from "../ui/Icon";
import { useI18n } from "../core/i18n/i18n";
import { useSettings } from "../core/settings/SettingsContext";
import { resolveTheme, systemPrefersDark } from "../core/theme/theme";
import { openPalette } from "./paletteBus";
import { useFavorites } from "../core/activity/activity";

export function Sidebar({ active }: { active: string }) {
  const { t } = useI18n();
  const { settings, update } = useSettings();
  const collapsed = settings.sidebarCollapsed;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ y: number; h: number } | null>(null);
  const [filter, setFilter] = useState("");
  const favs = useFavorites();
  const q = filter.trim().toLocaleLowerCase();
  const matches = (m: ModuleDef) => !q || `${t(`module.${m.id}.title`)} ${t(`module.${m.id}.desc`)} ${m.id}`.toLocaleLowerCase().includes(q);

  // Warm the module chunk when the pointer or focus reaches the link (skipped in low-resource mode).
  const prefetch = (m: ModuleDef) => {
    if (!settings.lowResourceMode && m.load) void m.load();
  };

  // The active highlight is one element that glides to the current link.
  useLayoutEffect(() => {
    const measure = () => {
      const link = scrollRef.current?.querySelector<HTMLElement>('.nav-link[aria-current="page"]');
      setIndicator(link ? { y: link.offsetTop, h: link.offsetHeight } : null);
    };
    measure();
    // Width changes (collapse animation, font size) move links: re-measure on resize only.
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    if (scrollRef.current) ro?.observe(scrollRef.current);
    return () => ro?.disconnect();
  }, [active, collapsed, settings.fontSize, settings.density, q, favs.length]);

  const dark = resolveTheme(settings.theme, systemPrefersDark()) === "dark";
  const toggleTheme = () => void update({ theme: dark ? "light" : "dark" });

  return (
    <nav className="sidebar" data-collapsed={collapsed} aria-label={t("nav.label")}>
      <div className="sidebar-head">
        {!collapsed && (
          <a className="brand" href="#/dashboard">
            <span className="brand-mark" aria-hidden="true"><GhostMark /></span>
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
      <div className="sidebar-scroll" ref={scrollRef}>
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
        {GROUPS.filter((g) => MODULES.some((m) => m.group === g && !m.hidden && matches(m))).map((g) => (
          <div className="nav-group" key={g} role="group" aria-label={t(`nav.group.${g}`)}>
            {!collapsed && <div className="nav-group-title">{t(`nav.group.${g}`)}</div>}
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
        ))}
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

/** The GhostCoder mark: a small ghost with a code cursor for eyes. */
export function GhostMark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5c-4.4 0-7.5 3.3-7.5 7.6v10.4c0 .8.9 1.2 1.5.7l1.4-1.2 1.6 1.4c.4.3.9.3 1.3 0L12 20l1.7 1.4c.4.3.9.3 1.3 0l1.6-1.4 1.4 1.2c.6.5 1.5.1 1.5-.7V10.1c0-4.3-3.1-7.6-7.5-7.6Z" fill="currentColor" />
      <path d="M8.6 9.2 6.9 11l1.7 1.8M15.4 9.2l1.7 1.8-1.7 1.8" stroke="var(--brand-ink, #0f1726)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
