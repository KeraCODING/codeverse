import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { Icon } from "../../ui/Icon";
import { ConfirmDialog } from "../../ui/ConfirmDialog";
import { EmptyState } from "../../ui/brand/GhostMark";
import {
  AGENT_ROLES,
  errorText,
  formatBytes,
  isTauri,
  isValidModelName,
  launchTool,
  loadFavorites,
  loadRoles,
  ollamaDelete,
  ollamaModels,
  ollamaPull,
  ollamaVersion,
  saveFavorites,
  saveRoles,
  scanTools,
  suggestModels,
  systemSnapshot,
  type AppKind,
  type DetectedApp,
  type OllamaModel,
  type PullProgress,
  type RoleAssignments,
  type ScanResult,
  type SystemSnapshot,
} from "./api";
import "./aicenter.css";

const TABS = ["overview", "tools", "models", "roles"] as const;
type Tab = (typeof TABS)[number];
const KINDS: AppKind[] = ["desktop", "cli", "local_runtime"];

export default function AiCenterPage() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("overview");
  const desktop = isTauri();

  // ---- system ----
  const [sys, setSys] = useState<SystemSnapshot | null>(null);
  useEffect(() => {
    if (!desktop) return;
    let alive = true;
    const tick = () => {
      if (document.hidden) return; // no work while the window is hidden
      systemSnapshot().then((s) => alive && setSys(s)).catch(() => {});
    };
    tick();
    const id = window.setInterval(tick, 2000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [desktop]);

  // ---- detection ----
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [favs, setFavs] = useState<string[]>(() => loadFavorites());
  const [launchMsg, setLaunchMsg] = useState<string | null>(null);
  const runScan = useCallback(async () => {
    if (!desktop) return;
    setScanning(true);
    setScanError(null);
    try {
      setScan(await scanTools());
    } catch (e) {
      setScanError(errorText(e));
    } finally {
      setScanning(false);
    }
  }, [desktop]);
  useEffect(() => {
    void runScan();
  }, [runScan]);
  const toggleFav = (id: string) => {
    const next = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
    setFavs(next);
    saveFavorites(next);
  };
  const launch = async (a: DetectedApp) => {
    setLaunchMsg(null);
    try {
      await launchTool(a.id);
      setLaunchMsg(t("aicenter.launched", { name: a.name }));
    } catch (e) {
      setLaunchMsg(`${t("aicenter.launchFailed", { name: a.name })} ${errorText(e)}`);
    }
  };

  // ---- ollama ----
  const [ollama, setOllama] = useState<{ checked: boolean; version: string | null }>({ checked: false, version: null });
  const [models, setModels] = useState<OllamaModel[]>([]);
  const [modelError, setModelError] = useState<string | null>(null);
  const refreshOllama = useCallback(async () => {
    const v = await ollamaVersion();
    setOllama({ checked: true, version: v });
    if (!v) return setModels([]);
    try {
      setModels(await ollamaModels());
      setModelError(null);
    } catch (e) {
      setModelError(errorText(e));
    }
  }, []);
  useEffect(() => {
    void refreshOllama();
  }, [refreshOllama]);

  const [pullName, setPullName] = useState("");
  const [pull, setPull] = useState<{ name: string; p: PullProgress | null; error?: string; done?: boolean } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const startPull = async (name: string) => {
    if (!isValidModelName(name) || abortRef.current) return;
    const ctl = new AbortController();
    abortRef.current = ctl;
    setPull({ name, p: null });
    try {
      await ollamaPull(name, (p) => setPull({ name, p }), ctl.signal);
      setPull({ name, p: null, done: true });
      setPullName("");
      void refreshOllama();
    } catch (e) {
      setPull({ name, p: null, error: ctl.signal.aborted ? t("aicenter.models.cancelled") : errorText(e) });
    } finally {
      abortRef.current = null;
    }
  };
  useEffect(() => () => abortRef.current?.abort(), []);
  const [toDelete, setToDelete] = useState<string | null>(null);

  // ---- roles ----
  const [roles, setRoles] = useState<RoleAssignments>(() => loadRoles());
  const setRole = (r: (typeof AGENT_ROLES)[number], model: string) => {
    const next = { ...roles };
    if (model) next[r] = model;
    else delete next[r];
    setRoles(next);
    saveRoles(next);
  };

  const suggestions = useMemo(() => (sys ? suggestModels(sys.memoryTotalBytes) : []), [sys]);
  const counts = useMemo(() => {
    const c: Record<AppKind, number> = { desktop: 0, cli: 0, local_runtime: 0 };
    scan?.apps.forEach((a) => (c[a.kind] += 1));
    return c;
  }, [scan]);
  const favApps = scan?.apps.filter((a) => favs.includes(a.id)) ?? [];
  const memPct = sys ? Math.round((sys.memoryUsedBytes / Math.max(1, sys.memoryTotalBytes)) * 100) : 0;

  return (
    <section className="page wide aic" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.aicenter.title")}</h1>
        <p className="muted">{t("aicenter.intro")}</p>
      </header>

      {!desktop && <div className="banner">{t("aicenter.desktopOnly")}</div>}

      <div className="aic-tabs" role="tablist" aria-label={t("module.aicenter.title")}>
        {TABS.map((x) => (
          <button key={x} type="button" role="tab" aria-selected={tab === x} className="aic-tab" onClick={() => setTab(x)}>
            {t(`aicenter.tab.${x}`)}
          </button>
        ))}
        <span className="aic-tab-ink" aria-hidden="true" style={{ transform: `translateX(${TABS.indexOf(tab) * 100}%)` }} />
      </div>

      <div className="aic-panel" key={tab} role="tabpanel">
        {tab === "overview" && (
          <div className="aic-grid">
            <div className="card aic-card">
              <h2>{t("aicenter.system.title")}</h2>
              {sys ? (
                <>
                  <Meter label={t("aicenter.system.cpu", { n: sys.cpuCount })} value={Math.round(sys.cpuUsagePercent)} />
                  <Meter label={`${t("aicenter.system.ram")} · ${formatBytes(sys.memoryUsedBytes)} / ${formatBytes(sys.memoryTotalBytes)}`} value={memPct} />
                  <p className="small muted">{[sys.osName, sys.osVersion, sys.arch].filter(Boolean).join(" · ")}</p>
                </>
              ) : (
                <p className="muted small">{desktop ? t("common.loading") : t("aicenter.desktopOnlyShort")}</p>
              )}
            </div>
            <div className="card aic-card">
              <h2>{t("aicenter.ollama.title")}</h2>
              <StatusLine ok={!!ollama.version} pending={!ollama.checked} text={ollama.version ? t("aicenter.ollama.running", { v: ollama.version }) : ollama.checked ? t("aicenter.ollama.notRunning") : t("common.loading")} />
              <p className="small muted">{ollama.version ? t("aicenter.ollama.models", { n: models.length }) : t("aicenter.ollama.howTo")}</p>
              <button type="button" className="btn small" onClick={() => void refreshOllama()}>
                <Icon name="route" size={14} /> {t("aicenter.recheck")}
              </button>
            </div>
            <div className="card aic-card">
              <h2>{t("aicenter.tools.title")}</h2>
              {scan ? (
                <ul className="aic-counts">
                  {KINDS.map((k) => (
                    <li key={k}>
                      <b>{counts[k]}</b>
                      <span>{t(`aicenter.kind.${k}`)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">{scanning ? t("aicenter.scanning") : desktop ? "—" : t("aicenter.desktopOnlyShort")}</p>
              )}
              <button type="button" className="btn small" disabled={!desktop || scanning} onClick={() => void runScan()}>
                <Icon name="search" size={14} /> {scanning ? t("aicenter.scanning") : t("aicenter.scan")}
              </button>
            </div>
            <div className="card aic-card aic-wide">
              <h2>★ {t("aicenter.favorites")}</h2>
              {favApps.length ? (
                <div className="aic-favs">
                  {favApps.map((a) => (
                    <button key={a.id} type="button" className="aic-fav" onClick={() => void launch(a)}>
                      <Icon name={a.kind === "cli" ? "terminal" : a.kind === "local_runtime" ? "box" : "spark"} size={16} />
                      {a.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted small">{t("aicenter.favoritesEmpty")}</p>
              )}
              {launchMsg && <p className="small" role="status">{launchMsg}</p>}
            </div>
          </div>
        )}

        {tab === "tools" && (
          <div className="card">
            <div className="row between wrap">
              <p className="muted small">
                {scan ? t("aicenter.scanSummary", { n: scan.apps.length, ms: scan.durationMs }) : t("aicenter.scanHint")}
              </p>
              <button type="button" className="btn" disabled={!desktop || scanning} onClick={() => void runScan()}>
                <Icon name="search" size={16} /> {scanning ? t("aicenter.scanning") : t("aicenter.scan")}
              </button>
            </div>
            {scanError && <div className="banner warn" role="alert">{scanError}</div>}
            {launchMsg && <p className="small" role="status">{launchMsg}</p>}
            {scan && scan.apps.length === 0 && <EmptyState>{t("aicenter.toolsEmpty")}</EmptyState>}
            {KINDS.map((k) => {
              const list = scan?.apps.filter((a) => a.kind === k) ?? [];
              if (!list.length) return null;
              return (
                <div key={k} className="aic-group">
                  <h3>{t(`aicenter.kind.${k}`)} <span className="badge">{list.length}</span></h3>
                  <ul className="aic-list">
                    {list.map((a) => (
                      <li key={a.id}>
                        <div className="aic-app">
                          <b>{a.name}</b>
                          <span className="small muted" title={a.path}>
                            {[a.version, a.wslDistro ? `WSL: ${a.wslDistro}` : null, a.detector].filter(Boolean).join(" · ")}
                          </span>
                        </div>
                        <button type="button" className="icon-btn" aria-pressed={favs.includes(a.id)} aria-label={t("aicenter.favorite")} title={t("aicenter.favorite")} onClick={() => toggleFav(a.id)}>
                          {favs.includes(a.id) ? "★" : "☆"}
                        </button>
                        <button type="button" className="btn small" onClick={() => void launch(a)}>
                          <Icon name="play" size={14} /> {t("aicenter.launch")}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            {scan && scan.errors.length > 0 && (
              <details className="small muted">
                <summary>{t("aicenter.scanErrors", { n: scan.errors.length })}</summary>
                <ul>{scan.errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
              </details>
            )}
          </div>
        )}

        {tab === "models" && (
          <div className="aic-grid">
            <div className="card aic-wide">
              <div className="row between wrap">
                <h2>{t("aicenter.models.installed")}</h2>
                <StatusLine ok={!!ollama.version} pending={!ollama.checked} text={ollama.version ? t("aicenter.ollama.running", { v: ollama.version }) : t("aicenter.ollama.notRunning")} />
              </div>
              {!ollama.version && ollama.checked && <p className="muted small">{t("aicenter.ollama.howTo")}</p>}
              {modelError && <div className="banner warn">{modelError}</div>}
              {ollama.version && models.length === 0 && <EmptyState>{t("aicenter.models.empty")}</EmptyState>}
              {models.length > 0 && (
                <ul className="aic-list">
                  {models.map((m) => (
                    <li key={m.name}>
                      <div className="aic-app">
                        <b className="mono">{m.name}</b>
                        <span className="small muted">{[formatBytes(m.size), m.parameterSize, m.quantization, m.family].filter(Boolean).join(" · ")}</span>
                      </div>
                      <button type="button" className="btn small danger" onClick={() => setToDelete(m.name)}>
                        {t("aicenter.models.remove")}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="card aic-wide">
              <h2>{t("aicenter.models.download")}</h2>
              <p className="muted small">{t("aicenter.models.downloadHint")}</p>
              {suggestions.length > 0 && (
                <div className="aic-suggest">
                  {suggestions.map((s) => (
                    <button key={s.name} type="button" className="aic-chip" disabled={!ollama.version || !!abortRef.current || models.some((m) => m.name === s.name)} onClick={() => void startPull(s.name)}>
                      <span className="mono">{s.name}</span>
                      <small>≈ {s.approxGb} GB · {t(`aicenter.models.role.${s.role}`)}</small>
                    </button>
                  ))}
                </div>
              )}
              <form
                className="row wrap aic-pull"
                onSubmit={(e) => {
                  e.preventDefault();
                  void startPull(pullName.trim());
                }}
              >
                <input className="mono" value={pullName} onChange={(e) => setPullName(e.target.value)} placeholder="qwen2.5-coder:1.5b" aria-label={t("aicenter.models.name")} aria-invalid={!!pullName && !isValidModelName(pullName.trim())} />
                <button type="submit" className="btn primary" disabled={!ollama.version || !isValidModelName(pullName.trim()) || !!abortRef.current}>
                  {t("aicenter.models.pull")}
                </button>
              </form>
              {pull && (
                <div className="aic-progress" role="status">
                  <div className="row between">
                    <span className="mono small">{pull.name}</span>
                    {abortRef.current && (
                      <button type="button" className="btn small" onClick={() => abortRef.current?.abort()}>
                        {t("common.cancel")}
                      </button>
                    )}
                  </div>
                  {pull.p && <Meter label={pull.p.status} value={pull.p.total ? Math.round((pull.p.completed / pull.p.total) * 100) : 0} detail={pull.p.total ? `${formatBytes(pull.p.completed)} / ${formatBytes(pull.p.total)}` : undefined} />}
                  {pull.done && <p className="small">{t("aicenter.models.done")}</p>}
                  {pull.error && <p className="small error-text">{pull.error}</p>}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "roles" && (
          <div className="card">
            <p className="muted small">{t("aicenter.roles.intro")}</p>
            {models.length === 0 && <div className="banner">{t("aicenter.roles.noModels")}</div>}
            <ul className="aic-roles">
              {AGENT_ROLES.map((r) => (
                <li key={r}>
                  <div>
                    <b>{t(`aicenter.role.${r}`)}</b>
                    <span className="small muted">{t(`aicenter.role.${r}.desc`)}</span>
                  </div>
                  <select value={roles[r] ?? ""} onChange={(e) => setRole(r, e.target.value)} aria-label={t(`aicenter.role.${r}`)}>
                    <option value="">{t("aicenter.roles.unassigned")}</option>
                    {models.map((m) => (
                      <option key={m.name} value={m.name}>{m.name}</option>
                    ))}
                    {roles[r] && !models.some((m) => m.name === roles[r]) && <option value={roles[r]}>{roles[r]} ({t("aicenter.roles.missing")})</option>}
                  </select>
                </li>
              ))}
            </ul>
            <p className="small muted">{t("aicenter.roles.note")}</p>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title={t("aicenter.models.removeTitle")}
        body={t("aicenter.models.removeBody", { name: toDelete ?? "" })}
        confirmLabel={t("aicenter.models.remove")}
        cancelLabel={t("common.cancel")}
        danger
        onConfirm={() => {
          const name = toDelete;
          setToDelete(null);
          if (name) ollamaDelete(name).then(refreshOllama, (e) => setModelError(errorText(e)));
        }}
        onClose={() => setToDelete(null)}
      />
    </section>
  );
}

function Meter({ label, value, detail }: { label: string; value: number; detail?: string }) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="aic-meter">
      <div className="row between small">
        <span>{label}</span>
        <span className="mono">{detail ?? `${v}%`}</span>
      </div>
      <div className="aic-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} aria-label={label}>
        <span style={{ transform: `scaleX(${v / 100})` }} />
      </div>
    </div>
  );
}

function StatusLine({ ok, pending, text }: { ok: boolean; pending: boolean; text: string }) {
  return (
    <p className="aic-status" data-state={pending ? "pending" : ok ? "ok" : "off"}>
      <span className="aic-dot" aria-hidden="true" />
      {text}
    </p>
  );
}
