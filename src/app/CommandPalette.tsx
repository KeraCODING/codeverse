import { useEffect, useMemo, useRef, useState } from "react";
import { MODULES } from "./modules";
import { Icon, type IconName } from "../ui/Icon";
import { useI18n } from "../core/i18n/i18n";
import { useSettings } from "../core/settings/SettingsContext";
import { LESSON_INDEX } from "../content";
import { useContent } from "../content/useContent";
import { normalize } from "../knowledge/normalize";
import { resolveTheme, systemPrefersDark } from "../core/theme/theme";
import type { DocType, SearchHit } from "../knowledge/search";
import { cachedTools, detectTools, isTauri, launchTool, loadRecent, type DevTool } from "../modules/devtools/api";

const TYPE_ICON: Record<DocType, IconName> = {
  language: "code", lesson: "book", term: "spark", technology: "box", field: "layers", error: "alert", comparison: "columns",
  cheatsheet: "doc", handbook: "book", git: "branch", security: "shield", visual: "eye", task: "play", project: "folder",
};

interface Item {
  id: string;
  group: "actions" | "sections" | "lessons" | "results" | "search";
  icon: IconName;
  label: string;
  hint?: string;
  run: () => void;
}

const go = (path: string) => {
  location.hash = `#/${path}`;
};

/** Keyboard-first launcher: sections, lessons and actions in one filtered list. */
export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { tx } = useContent();
  const { settings, update } = useSettings();
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState(0);
  const [hits, setHits] = useState<SearchHit[]>([]);

  // Live results from the Universal Search index (all content). The index is a lazy chunk,
  // loaded on the first keystroke and cached afterwards.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    let live = true;
    const id = setTimeout(() => {
      void import("../knowledge/search").then((m) => live && setHits(m.search(q, { limit: 8 })));
    }, 80);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [query]);
  // Developer tools for "Open …" commands (desktop only; uses the last detection when available).
  const [tools, setTools] = useState<DevTool[]>(() => cachedTools() ?? []);
  useEffect(() => {
    if (!isTauri() || cachedTools()) return;
    let live = true;
    detectTools().then((l) => live && setTools(l), () => {});
    return () => {
      live = false;
    };
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const all = useMemo<Item[]>(() => {
    const dark = resolveTheme(settings.theme, systemPrefersDark()) === "dark";
    const actions: Item[] = [
      { id: "a-py", group: "actions", icon: "terminal", label: t("palette.runPython"), run: () => go("codelab?lang=python") },
      { id: "a-web", group: "actions", icon: "globe", label: t("palette.webPreview"), run: () => go("codelab?lang=web") },
      { id: "a-ts", group: "actions", icon: "code", label: t("palette.runTs"), run: () => go("codelab?lang=typescript") },
      { id: "a-note", group: "actions", icon: "note", label: t("palette.newNote"), run: () => go("notes") },
      { id: "a-theme", group: "actions", icon: dark ? "sun" : "moon", label: dark ? t("palette.lightTheme") : t("palette.darkTheme"), run: () => void update({ theme: dark ? "light" : "dark" }) },
      ...(["learn", "build", "analyze", "all"] as const).map<Item>((m) => ({
        id: `a-mode-${m}`, group: "actions", icon: "layers", label: t("palette.mode", { mode: t(`mode.${m}`) }), hint: t("mode.label"),
        run: () => void update({ workMode: m }),
      })),
      { id: "a-cyber", group: "actions", icon: "spark", label: t("palette.cyberTheme"), run: () => void update({ theme: "cyber" }) },
      { id: "a-rain", group: "actions", icon: "eye", label: settings.codeRain ? t("palette.rainOff") : t("palette.rainOn"), run: () => void update({ codeRain: !settings.codeRain }) },
      ...tools.filter((x) => x.installed).map<Item>((x) => ({
        id: `a-tool-${x.id}`, group: "actions", icon: "terminal", label: t("palette.openTool", { name: x.name }), hint: t("module.devtools.title"),
        // Opens in the working folder chosen in Developer Tools (validated by the backend).
        run: () => void launchTool(x.id, x.opensDir && x.kind !== "ide" ? loadRecent()[0] ?? null : null).catch(() => go("devtools")),
      })),
      { id: "a-side", group: "actions", icon: "menu", label: settings.sidebarCollapsed ? t("nav.expand") : t("nav.collapse"), run: () => void update({ sidebarCollapsed: !settings.sidebarCollapsed }) },
    ];
    const sections: Item[] = MODULES.filter((m) => m.status === "done" && !m.hidden).map((m) => ({
      id: `m-${m.id}`,
      group: "sections",
      icon: m.icon,
      label: t(`module.${m.id}.title`),
      hint: t(`nav.group.${m.group}`),
      run: () => go(m.id),
    }));
    const lessons: Item[] = LESSON_INDEX.map((l) => ({
      id: `l-${l.id}`,
      group: "lessons",
      icon: "doc",
      label: tx(l.title),
      hint: l.language,
      run: () => go(`languages/${l.language}/${l.id}`),
    }));
    return [...actions, ...sections, ...lessons];
  }, [t, tx, settings.theme, settings.sidebarCollapsed, settings.codeRain, update, tools]);

  const items = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return all.filter((x) => x.group !== "lessons").concat(all.filter((x) => x.group === "lessons").slice(0, 5));
    const scored = all
      .map((x) => {
        const label = normalize(x.label);
        const hint = normalize(x.hint ?? "");
        const score = label.startsWith(q) ? 3 : label.split(/\s+/).some((w) => w.startsWith(q)) ? 2 : label.includes(q) || hint.includes(q) ? 1 : 0;
        return { x, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
    const out = scored.map((r) => r.x);
    const seen = new Set(out.filter((x) => x.group === "lessons").map((x) => x.id.slice(2)));
    for (const h of hits) {
      if (h.doc.type === "lesson" && seen.has(h.doc.key.slice(7))) continue;
      const title = typeof h.doc.title === "string" ? h.doc.title : tx(h.doc.title);
      const href = h.doc.href.replace(/^#\//, "");
      out.push({ id: `r-${h.doc.key}`, group: "results", icon: TYPE_ICON[h.doc.type], label: title, hint: t(`search.type.${h.doc.type}`), run: () => go(href) });
    }
    out.push({ id: "search", group: "search", icon: "search", label: t("palette.searchAll", { q: query.trim() }), run: () => go(`search?q=${encodeURIComponent(query.trim())}`) });
    return out;
  }, [all, query, t, hits, tx]);

  useEffect(() => setSel(0), [query]);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => prev?.focus?.();
  }, []);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const choose = (it: Item | undefined) => {
    if (!it) return;
    onClose();
    it.run();
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((s) => Math.min(items.length - 1, s + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((s) => Math.max(0, s - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(items[sel]);
    } else if (e.key === "Tab") {
      e.preventDefault(); // focus stays in the palette
    }
  };

  let lastGroup = "";
  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t("palette.title")} onKeyDown={onKey}>
        <input
          ref={inputRef}
          className="palette-input"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[sel] ? `pal-${items[sel].id}` : undefined}
          placeholder={t("palette.placeholder")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul className="palette-list" id="palette-list" role="listbox" ref={listRef}>
          {items.length === 0 && <li className="palette-empty">{t("palette.empty")}</li>}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? <li className="palette-group" role="presentation">{t(`palette.group.${it.group}`)}</li> : null;
            lastGroup = it.group;
            return [
              head,
              <li
                key={it.id}
                id={`pal-${it.id}`}
                role="option"
                aria-selected={i === sel}
                className="palette-item"
                onMouseMove={() => i !== sel && setSel(i)}
                onClick={() => choose(it)}
              >
                <Icon name={it.icon} />
                <span>{it.label}</span>
                {it.hint && <span className="hint">{it.hint}</span>}
              </li>,
            ];
          })}
        </ul>
        <div className="palette-foot" aria-hidden="true">
          <span><kbd>↑</kbd> <kbd>↓</kbd> {t("palette.move")}</span>
          <span><kbd>Enter</kbd> {t("palette.choose")}</span>
          <span><kbd>Esc</kbd> {t("palette.close")}</span>
        </div>
      </div>
    </div>
  );
}
