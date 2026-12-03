import { comboOf, matches } from "../core/shortcuts";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../core/i18n/i18n";
import { clearNotices, markAllRead, toggleFavorite, useFavorites, useNotices } from "../core/activity/activity";
import { useLocalState } from "../core/localState";
import { useSettings } from "../core/settings/SettingsContext";
import { openPalette } from "./paletteBus";
import { navigate } from "./router";
import { resolveTheme, systemPrefersDark } from "../core/theme/theme";
import { GhostPulse } from "./GhostPulse";
import { toggleMentor } from "../modules/mentor/store";
import { invoke, isMobile, isTauri } from "../modules/studio/api";

export interface Profile { name: string; avatar: string; bio: string; goal: string }
export const EMPTY_PROFILE: Profile = { name: "", avatar: "👻", bio: "", goal: "" };
export const useProfile = () => useLocalState<Profile>("cv.profile", EMPTY_PROFILE);

const SHORTCUT_LIST = (): [string, string][] => [
  [comboOf("palette"), "shortcuts.palette"],
  [comboOf("favorite"), "shortcuts.favorite"],
  [comboOf("notifications"), "shortcuts.notifications"],
  [comboOf("sidebar"), "shortcuts.sidebar"],
  [comboOf("theme"), "shortcuts.theme"],
  [comboOf("home"), "shortcuts.home"],
  [comboOf("mentor"), "sc.mentor"],
  ["/", "shortcuts.filter"],
  ["?", "shortcuts.help"],
  ["Esc", "shortcuts.close"],
];

const typing = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

/** Page-level actions shown above every page: favourite, notifications, shortcuts and profile. */
export function TopBar({ moduleId }: { moduleId: string }) {
  const { t, formatDateTime } = useI18n();
  const { settings, update } = useSettings();
  const favs = useFavorites();
  const notices = useNotices();
  const [profile] = useProfile();
  const [panel, setPanel] = useState<"none" | "notices" | "keys">("none");
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    addEventListener("online", up);
    addEventListener("offline", down);
    return () => (removeEventListener("online", up), removeEventListener("offline", down));
  }, []);
  const [hash, setHash] = useState(location.hash || `#/${moduleId}`);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = () => setHash(location.hash || `#/${moduleId}`);
    on();
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, [moduleId]);
  const href = hash.split("?")[0];
  const fav = favs.some((f) => f.href === href);
  const unread = notices.filter((n) => !n.read).length;
  const toggleFav = () => {
    const title = document.querySelector("#page-title")?.textContent?.trim() || t(`module.${moduleId}.title`);
    toggleFavorite({ href, title, module: moduleId });
  };

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key === "Escape" && panel !== "none") return setPanel("none");
      if (matches(e, "favorite")) return (e.preventDefault(), toggleFav());
      if (matches(e, "notifications")) return (e.preventDefault(), setPanel((p) => (p === "notices" ? "none" : "notices")));
      if (matches(e, "theme")) return (e.preventDefault(), void update({ theme: resolveTheme(settings.theme, systemPrefersDark()) === "dark" ? "light" : "dark" }));
      if (matches(e, "home")) return (e.preventDefault(), navigate("/dashboard"));
      if (matches(e, "sidebar") && !location.hash.startsWith("#/studio")) return (e.preventDefault(), void update({ sidebarCollapsed: !settings.sidebarCollapsed }));
      if (e.altKey) return;
      if (typing(e) || e.ctrlKey || e.metaKey) return;
      if (e.key === "?") (e.preventDefault(), setPanel((p) => (p === "keys" ? "none" : "keys")));
      else if (e.key === "/") {
        const f = document.querySelector<HTMLInputElement>(".nav-filter");
        if (f) (e.preventDefault(), f.focus());
      }
    };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  });
  useEffect(() => {
    if (panel === "none") return;
    const close = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setPanel("none");
    addEventListener("pointerdown", close);
    return () => removeEventListener("pointerdown", close);
  }, [panel]);

  return (
    <div className="topbar" ref={wrap}>
      <GhostPulse onClick={toggleMentor} />
      <span className="top-btn" title={online ? t("top.online") : t("top.offline")} aria-label={online ? t("top.online") : t("top.offline")} role="img"><span className="net-dot" data-online={online} /></span>
      {isTauri() && !isMobile() && (
        <button type="button" className="top-btn" onClick={() => void invoke("hud_toggle")} title={t("top.hud")} aria-label={t("top.hud")}>▣</button>
      )}
      <button type="button" className={`top-btn${fav ? " on" : ""}`} onClick={toggleFav} aria-pressed={fav} title={`${fav ? t("top.unfavorite") : t("top.favorite")} (Alt+S)`} aria-label={fav ? t("top.unfavorite") : t("top.favorite")}>
        {fav ? "★" : "☆"}
      </button>
      <button type="button" className="top-btn" onClick={() => setPanel(panel === "notices" ? "none" : "notices")} aria-expanded={panel === "notices"} title={`${t("top.notifications")} (Alt+N)`} aria-label={t("top.notifications")}>
        🔔{unread > 0 && <span className="top-badge" aria-label={t("top.unread", { n: unread })}>{unread}</span>}
      </button>
      <button type="button" className="top-btn" onClick={() => setPanel(panel === "keys" ? "none" : "keys")} aria-expanded={panel === "keys"} title={`${t("top.shortcuts")} (?)`} aria-label={t("top.shortcuts")}>
        ⌨
      </button>
      <a className="top-profile" href="#/settings" title={t("top.profile")}>
        <span className="top-avatar" aria-hidden="true">{profile.avatar || "👻"}</span>
        <span className="top-name">{profile.name || t("top.guest")}</span>
      </a>

      {panel === "notices" && (
        <div className="top-panel" role="dialog" aria-label={t("top.notifications")}>
          <div className="row">
            <strong className="grow">{t("top.notifications")}</strong>
            <button type="button" className="btn small" onClick={markAllRead} disabled={!unread}>{t("top.markRead")}</button>
            <button type="button" className="btn small" onClick={clearNotices} disabled={!notices.length}>{t("top.clear")}</button>
          </div>
          {notices.length === 0 ? <p className="small muted">{t("top.noNotices")}</p> : (
            <ul className="top-list">
              {notices.map((n) => (
                <li key={n.id} className={n.read ? "" : "unread"}>
                  <a href={n.href ?? "#/dashboard"} onClick={() => setPanel("none")}>
                    <b>{n.title}</b>
                    {n.body && <span>{n.body}</span>}
                    <time className="small muted">{formatDateTime(n.at)}</time>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {panel === "keys" && (
        <div className="top-panel" role="dialog" aria-label={t("top.shortcuts")}>
          <strong>{t("top.shortcuts")}</strong>
          <table className="lab-table">
            <tbody>
              {SHORTCUT_LIST().filter(([k]) => k).map(([k, d]) => (
                <tr key={k}><td><kbd>{k}</kbd></td><td>{t(d)}</td></tr>
              ))}
            </tbody>
          </table>
          <div className="row" style={{ gap: 6 }}>
            <button type="button" className="btn small" onClick={() => (setPanel("none"), openPalette())}>{t("palette.open")}</button>
            <a className="btn small" href="#/settings?section=shortcuts" onClick={() => setPanel("none")}>{t("sc.edit")}</a>
          </div>
        </div>
      )}
    </div>
  );
}
