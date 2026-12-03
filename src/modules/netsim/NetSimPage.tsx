// Network Simulator page: change the network and the protocol, watch the load waterfall change.
import { useMemo, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { PRESETS, simulate, type NetParams, type Phase } from "./model";

const COLORS: Record<Phase["name"], string> = { dns: "#56d4e8", tcp: "#e0b45c", tls: "#f0a6c9", quic: "#c4a8ff", wait: "#7d76a0", download: "#3ecf8e" };
const DEFAULT: NetParams = { ...PRESETS.fourG, proto: "http2", tls: "1.3", dnsCached: false, serverMs: 80, htmlKb: 30, resources: 20, resourceKb: 40 };

export default function NetSimPage() {
  const { t } = useI18n();
  const [p, setP] = useState<NetParams>(DEFAULT);
  const r = useMemo(() => simulate(p), [p]);
  const compare = useMemo(() => (["http1", "http2", "http3"] as const).map((proto) => [proto, simulate({ ...p, proto }).total] as const), [p]);
  const set = <K extends keyof NetParams>(k: K, v: NetParams[K]) => setP((o) => ({ ...o, [k]: v }));
  const num = (k: keyof NetParams, lo: number, hi: number, step = 1, unit = "") => (
    <label className="field"><span>{t(`ns.${k}`)}: <b>{p[k] as number}{unit}</b></span><input type="range" min={lo} max={hi} step={step} value={p[k] as number} onChange={(e) => set(k, +e.target.value as never)} /></label>
  );
  const scale = Math.max(1, r.total);
  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head"><h1 id="page-title">{t("module.netsim.title")}</h1><p className="muted">{t("module.netsim.desc")}</p></header>
      <div className="row wrap" style={{ gap: 6 }}>
        {Object.entries(PRESETS).map(([k, v]) => <button key={k} type="button" className="aic-chip" aria-pressed={p.rttMs === v.rttMs && p.mbps === v.mbps && p.lossPct === v.lossPct} onClick={() => setP((o) => ({ ...o, ...v }))}>{t(`ns.preset.${k}`)}</button>)}
      </div>
      <div className="card ns-controls">
        {num("rttMs", 1, 800, 1, " ms")}
        {num("mbps", 0.5, 500, 0.5, " Mbps")}
        {num("lossPct", 0, 10, 0.1, "%")}
        {num("serverMs", 0, 1000, 10, " ms")}
        {num("htmlKb", 1, 500, 1, " KB")}
        {num("resources", 0, 80)}
        {num("resourceKb", 1, 500, 1, " KB")}
        <label className="field"><span>{t("ns.proto")}</span><select value={p.proto} onChange={(e) => set("proto", e.target.value as NetParams["proto"])}><option value="http1">HTTP/1.1</option><option value="http2">HTTP/2</option><option value="http3">HTTP/3 (QUIC)</option></select></label>
        <label className="field"><span>TLS</span><select value={p.tls} disabled={p.proto === "http3"} onChange={(e) => set("tls", e.target.value as NetParams["tls"])}><option value="none">{t("ns.noTls")}</option><option value="1.2">TLS 1.2</option><option value="1.3">TLS 1.3</option></select></label>
        <label className="row small" style={{ gap: 6 }}><input type="checkbox" checked={p.dnsCached} onChange={(e) => set("dnsCached", e.target.checked)} />{t("ns.dnsCached")}</label>
      </div>
      <div className="tl-stats">
        <div className="hero-stat"><b>{(r.total / 1000).toFixed(2)} s</b><span className="small muted">{t("ns.total")}</span></div>
        <div className="hero-stat"><b>{r.roundTrips}</b><span className="small muted">{t("ns.rts")}</span></div>
        <div className="hero-stat"><b>{(r.bytes / 1024 / 1024).toFixed(2)} MB</b><span className="small muted">{t("ns.bytes")}</span></div>
        {compare.map(([proto, ms]) => <div key={proto} className="hero-stat" data-on={proto === p.proto}><b>{(ms / 1000).toFixed(2)} s</b><span className="small muted">{proto === "http1" ? "HTTP/1.1" : proto === "http2" ? "HTTP/2" : "HTTP/3"}</span></div>)}
      </div>
      <div className="card">
        <h2>{t("ns.waterfall")}</h2>
        <div className="ns-legend small">{(Object.keys(COLORS) as Phase["name"][]).map((k) => <span key={k}><i style={{ background: COLORS[k] }} />{t(`ns.phase.${k}`)}</span>)}</div>
        <div className="ns-wf" role="img" aria-label={t("ns.waterfall")}>
          {r.lanes.map((l, i) => (
            <div key={i} className="ns-lane">
              <span className="small muted">{l.label}</span>
              <div className="ns-track">{l.phases.map((ph, j) => <span key={j} title={`${t(`ns.phase.${ph.name}`)}: ${Math.round(ph.end - ph.start)} ms`} style={{ left: `${(ph.start / scale) * 100}%`, width: `${Math.max(0.3, ((ph.end - ph.start) / scale) * 100)}%`, background: COLORS[ph.name] }} />)}</div>
            </div>
          ))}
          {p.resources > 12 && <p className="small muted">{t("ns.more", { n: p.resources - 12 })}</p>}
        </div>
        <p className="small muted">{t("ns.model")}</p>
      </div>
      <div className="card"><h2>{t("ns.learn")}</h2><ul className="small">{["rtt", "slowstart", "tls", "h2", "h3", "loss"].map((k) => <li key={k}>{t(`ns.tip.${k}`)}</li>)}</ul></div>
      <style>{`.ns-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px 16px}.ns-legend{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:8px}.ns-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px}
        .ns-wf{display:grid;gap:4px}.ns-lane{display:grid;grid-template-columns:48px 1fr;gap:8px;align-items:center}.ns-track{position:relative;height:14px;background:var(--bg-2);border-radius:4px}.ns-track span{position:absolute;top:2px;bottom:2px;border-radius:3px;transition:left .3s,width .3s}
        .hero-stat[data-on="true"]{outline:1px solid var(--accent)}`}</style>
    </section>
  );
}
