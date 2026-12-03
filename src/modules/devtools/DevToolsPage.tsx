import { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { Icon } from "../../ui/Icon";
import { EmptyState } from "../../ui/brand/GhostMark";
import {
  INSTALL_HELP,
  detectTools,
  errorText,
  helpKey,
  isTauri,
  launchTool,
  loadRecent,
  loadShowMissing,
  pickFile,
  pickFolder,
  rememberFolder,
  saveShowMissing,
  visibleTools,
  type DevTool,
  type ToolKind,
} from "./api";
import "./devtools.css";

type Notice = { kind: "ok" | "error"; text: string } | null;

export default function DevToolsPage() {
  const { t } = useI18n();
  const desktop = isTauri();
  const [tools, setTools] = useState<DevTool[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMissing, setShowMissing] = useState(loadShowMissing);
  const [recent, setRecent] = useState<string[]>(loadRecent);
  const [cwd, setCwd] = useState<string | null>(() => loadRecent()[0] ?? null);
  const [notice, setNotice] = useState<Notice>(null);
  const [help, setHelp] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!desktop) return;
    setBusy(true);
    setError(null);
    try {
      setTools(await detectTools());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }, [desktop]);
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const list = useMemo(() => (tools ? visibleTools(tools, showMissing) : []), [tools, showMissing]);
  const installedCount = tools?.filter((x) => x.installed).length ?? 0;

  const chooseFolder = async () => {
    const dir = await pickFolder(t("devtools.cwd.pick"));
    if (dir) {
      setCwd(dir);
      setRecent((r) => rememberFolder(r, dir));
    }
  };

  const open = async (tool: DevTool, file?: string | null) => {
    setNotice(null);
    try {
      await launchTool(tool.id, tool.opensDir ? cwd : null, file ?? null);
      setNotice({ kind: "ok", text: t("devtools.launched", { name: tool.name }) });
    } catch (e) {
      setNotice({ kind: "error", text: `${t("devtools.launchFailed", { name: tool.name })} ${errorText(e)}` });
    }
  };

  const openSolution = async (tool: DevTool) => {
    const file = await pickFile(t("devtools.openSolution"), tool.opensFiles);
    if (file) await open(tool, file);
  };

  return (
    <section className="page wide dvt" aria-labelledby="page-title">
      <header className="page-head row between wrap">
        <div>
          <h1 id="page-title">{t("module.devtools.title")}</h1>
          <p className="muted">{t("devtools.intro")}</p>
        </div>
        <div className="row wrap dvt-head-actions">
          <label className="row small">
            <input type="checkbox" className="switch" checked={showMissing} onChange={(e) => (setShowMissing(e.target.checked), saveShowMissing(e.target.checked))} />
            {t("devtools.showMissing")}
          </label>
          <button type="button" className="btn" disabled={!desktop || busy} onClick={() => void refresh()}>
            <Icon name="search" size={16} /> {busy ? t("devtools.detecting") : t("devtools.refresh")}
          </button>
        </div>
      </header>

      {!desktop && <div className="banner">{t("devtools.desktopOnly")}</div>}

      <div className="card dvt-cwd">
        <div className="dvt-cwd-main">
          <Icon name="folder" />
          <div>
            <b>{t("devtools.cwd.title")}</b>
            <span className="small muted mono" title={cwd ?? undefined}>{cwd ?? t("devtools.cwd.none")}</span>
          </div>
        </div>
        <div className="row wrap">
          {recent.length > 1 && (
            <select value={cwd ?? ""} onChange={(e) => setCwd(e.target.value || null)} aria-label={t("devtools.cwd.recent")}>
              <option value="">{t("devtools.cwd.home")}</option>
              {recent.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
          <button type="button" className="btn" disabled={!desktop} onClick={() => void chooseFolder()}>
            {t("devtools.cwd.pick")}
          </button>
          {cwd && (
            <button type="button" className="btn" onClick={() => setCwd(null)}>
              {t("devtools.cwd.clear")}
            </button>
          )}
        </div>
      </div>

      {error && <div className="banner warn" role="alert">{error}</div>}
      {notice && <div className={`banner${notice.kind === "error" ? " warn" : ""}`} role="status">{notice.text}</div>}
      {tools && <p className="small muted">{t("devtools.summary", { n: installedCount, total: tools.length })}</p>}
      {tools && list.length === 0 && <EmptyState>{t("devtools.empty")}</EmptyState>}

      <ul className="dvt-grid">
        {list.map((tool) => {
          const hk = helpKey(tool);
          return (
            <li key={tool.id} className="tile dvt-card" data-installed={tool.installed}>
              <div className="dvt-top">
                <ToolGlyph kind={tool.kind} kali={/kali/i.test(tool.name)} />
                <div className="dvt-title">
                  <b>{tool.name}</b>
                  <span className="small muted">{t(`devtools.kind.${tool.kind}`)}{tool.version ? ` · ${tool.version}` : ""}</span>
                </div>
                <span className={`dvt-status ${tool.installed ? "ok" : "off"}`}>
                  {tool.installed ? t("devtools.installed") : t("devtools.missing")}
                </span>
              </div>
              {tool.path && tool.installed && <p className="dvt-path mono small" title={tool.path}>{tool.path}</p>}
              <div className="row wrap dvt-actions">
                {tool.installed ? (
                  <>
                    <button type="button" className="btn primary small" onClick={() => void open(tool)}>
                      <Icon name="play" size={14} /> {tool.opensDir && cwd && tool.kind !== "ide" ? t("devtools.openHere") : t("devtools.launch")}
                    </button>
                    {tool.kind === "ide" && cwd && (
                      <button type="button" className="btn small" onClick={() => void open(tool)}>
                        {t("devtools.openFolder")}
                      </button>
                    )}
                    {tool.opensFiles.length > 0 && (
                      <button type="button" className="btn small" onClick={() => void openSolution(tool)}>
                        {t("devtools.openSolution")}
                      </button>
                    )}
                  </>
                ) : (
                  hk && (
                    <button type="button" className="btn small" aria-expanded={help === tool.id} onClick={() => setHelp(help === tool.id ? null : tool.id)}>
                      {t("devtools.howToInstall")}
                    </button>
                  )
                )}
              </div>
              {!tool.installed && hk && help === tool.id && (
                <div className="dvt-help small">
                  <p>{t(`devtools.help.${hk}`)}</p>
                  {INSTALL_HELP[hk].command && <CopyLine text={INSTALL_HELP[hk].command!} />}
                  <CopyLine text={INSTALL_HELP[hk].url} />
                  <p className="muted">{t("devtools.help.note")}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <p className="small muted">{t("devtools.footer")}</p>
    </section>
  );
}

function CopyLine({ text }: { text: string }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <div className="dvt-copy">
      <code>{text}</code>
      <button
        type="button"
        className="btn small"
        onClick={() =>
          navigator.clipboard?.writeText(text).then(
            () => (setDone(true), window.setTimeout(() => setDone(false), 1500)),
            () => {},
          )
        }
      >
        {done ? t("devtools.copied") : t("devtools.copy")}
      </button>
    </div>
  );
}

/** Custom line glyphs per tool kind (consistent with the app's icon set). */
function ToolGlyph({ kind, kali }: { kind: ToolKind; kali: boolean }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <span className="dvt-glyph" data-kind={kali ? "kali" : kind} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24">
        {kind === "ide" && (<><path {...p} d="M17 3 8 11l-4-3-2 1v6l2 1 4-3 9 8 4-2V5z" /><path {...p} d="m17 8-5 4 5 4z" /></>)}
        {kind === "editor" && (<><path {...p} d="m8 8-4 4 4 4M16 8l4 4-4 4" /><path {...p} d="m13.5 5-3 14" /></>)}
        {kind === "shell" && (<><rect {...p} x="3" y="4" width="18" height="16" rx="2" /><path {...p} d="m7 9 3 3-3 3M12 15h5" /></>)}
        {kind === "terminal" && (<><rect {...p} x="3" y="4" width="18" height="16" rx="2" /><path {...p} d="M3 8h18M7 12l2 2-2 2M11 16h4" /></>)}
        {kind === "wsl" && !kali && (<><circle {...p} cx="12" cy="12" r="8" /><path {...p} d="M8 10h.01M16 10h.01M8.5 15c2 1.5 5 1.5 7 0" /></>)}
        {kind === "wsl" && kali && (<path {...p} d="M4 18c3-1 4-4 5-7s3-6 7-6c-2 1-3 3-2 5s4 2 6 1c-1 3-4 4-7 4-2 0-3 1-4 3" />)}
      </svg>
    </span>
  );
}
