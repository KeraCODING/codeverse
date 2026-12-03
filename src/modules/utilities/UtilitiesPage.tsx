import { useEffect, useState } from "react";
import { useI18n } from "../../core/i18n/i18n";
import { b64decode, b64encode, decodeJwt, epochToIso, explainCron, formatJson, hash, hexToRgb, lineDiff, regexTest, rgbToHsl, uuidv4 } from "./tools";
import "./utilities.css";

const TOOLS = ["json", "regex", "base64", "jwt", "uuid", "hash", "color", "cron", "time", "diff", "url"] as const;
type Tool = (typeof TOOLS)[number];

export default function UtilitiesPage() {
  const { t } = useI18n();
  const [tool, setTool] = useState<Tool>("json");
  return (
    <section className="page wide" aria-labelledby="page-title">
      <header className="page-head">
        <h1 id="page-title">{t("module.utilities.title")}</h1>
        <p className="muted">{t("module.utilities.desc")}</p>
      </header>
      <div className="ut-tabs" role="tablist">
        {TOOLS.map((x) => <button key={x} type="button" role="tab" aria-selected={tool === x} className="aic-chip" onClick={() => setTool(x)}>{t(`ut.${x}`)}</button>)}
      </div>
      <div className="card ut-body" key={tool}>
        {tool === "json" && <JsonTool />}
        {tool === "regex" && <RegexTool />}
        {tool === "base64" && <Base64Tool />}
        {tool === "jwt" && <JwtTool />}
        {tool === "uuid" && <UuidTool />}
        {tool === "hash" && <HashTool />}
        {tool === "color" && <ColorTool />}
        {tool === "cron" && <CronTool />}
        {tool === "time" && <TimeTool />}
        {tool === "diff" && <DiffTool />}
        {tool === "url" && <UrlTool />}
      </div>
    </section>
  );
}

const Area = (p: { value: string; onChange: (v: string) => void; label: string; rows?: number }) => (
  <label className="ut-field"><span>{p.label}</span><textarea className="mono" rows={p.rows ?? 8} value={p.value} onChange={(e) => p.onChange(e.target.value)} spellCheck={false} /></label>
);
const Out = ({ text, error }: { text: string; error?: boolean }) => {
  const { t } = useI18n();
  return (
    <div className="ut-out">
      <pre className={`mono${error ? " ut-err" : ""}`}>{text}</pre>
      {!error && text && <button type="button" className="btn small" onClick={() => void navigator.clipboard?.writeText(text)}>{t("mentor.copy")}</button>}
    </div>
  );
};

function JsonTool() {
  const { t } = useI18n();
  const [s, setS] = useState('{"name":"GhostCoder","tags":["offline","ai"]}');
  const [ind, setInd] = useState(2);
  const r = formatJson(s, ind);
  return (<>
    <Area label={t("ut.input")} value={s} onChange={setS} />
    <label className="row small" style={{ gap: 8 }}>{t("ut.indent")}<select value={ind} onChange={(e) => setInd(+e.target.value)}><option value={0}>0 (minify)</option><option value={2}>2</option><option value={4}>4</option></select></label>
    <Out text={r.ok ? r.out : r.error} error={!r.ok} />
  </>);
}
function RegexTool() {
  const { t } = useI18n();
  const [p, setP] = useState("(\\w+)@(\\w+)\\.com");
  const [f, setF] = useState("i");
  const [s, setS] = useState("ana@mail.com, raj@site.com");
  const r = regexTest(p, f.replace(/[^gimsuy]/g, ""), s);
  return (<>
    <div className="row wrap" style={{ gap: 8 }}><label className="ut-field" style={{ flex: 1 }}><span>{t("ut.pattern")}</span><input className="mono" value={p} onChange={(e) => setP(e.target.value)} /></label><label className="ut-field"><span>{t("ut.flags")}</span><input className="mono" value={f} onChange={(e) => setF(e.target.value)} size={6} /></label></div>
    <Area label={t("ut.input")} value={s} onChange={setS} rows={4} />
    {r.ok ? <Out text={r.matches.length ? r.matches.map((m, i) => `#${i + 1} @${m.index}: ${m.text}${m.groups.length ? `  [${m.groups.join(" | ")}]` : ""}`).join("\n") : t("ut.noMatch")} /> : <Out text={r.error} error />}
  </>);
}
function Base64Tool() {
  const { t } = useI18n();
  const [s, setS] = useState("Salam, GhostCoder!");
  const [dec, setDec] = useState(false);
  let out = "", err = false;
  try { out = dec ? b64decode(s) : b64encode(s); } catch { out = t("ut.invalid"); err = true; }
  return (<><Area label={t("ut.input")} value={s} onChange={setS} rows={4} /><div className="row" style={{ gap: 6 }}><button type="button" className="btn small" aria-pressed={!dec} onClick={() => setDec(false)}>{t("ut.encode")}</button><button type="button" className="btn small" aria-pressed={dec} onClick={() => setDec(true)}>{t("ut.decode")}</button></div><Out text={out} error={err} /></>);
}
function UrlTool() {
  const { t } = useI18n();
  const [s, setS] = useState("https://example.com/?q=ghost coder&lang=az");
  const [dec, setDec] = useState(false);
  let out = "", err = false;
  try { out = dec ? decodeURIComponent(s) : encodeURIComponent(s); } catch { out = t("ut.invalid"); err = true; }
  return (<><Area label={t("ut.input")} value={s} onChange={setS} rows={3} /><div className="row" style={{ gap: 6 }}><button type="button" className="btn small" aria-pressed={!dec} onClick={() => setDec(false)}>{t("ut.encode")}</button><button type="button" className="btn small" aria-pressed={dec} onClick={() => setDec(true)}>{t("ut.decode")}</button></div><Out text={out} error={err} /></>);
}
function JwtTool() {
  const { t } = useI18n();
  const [s, setS] = useState("");
  const r = s.trim() ? decodeJwt(s) : null;
  return (<><Area label="JWT" value={s} onChange={setS} rows={4} /><p className="small muted">{t("ut.jwtNote")}</p>{s.trim() && <Out text={r ? JSON.stringify({ header: r.header, payload: r.payload, expires: r.expires }, null, 2) : t("ut.invalid")} error={!r} />}</>);
}
function UuidTool() {
  const { t } = useI18n();
  const [list, setList] = useState<string[]>(() => [uuidv4()]);
  return (<><button type="button" className="btn primary small" onClick={() => setList(Array.from({ length: 5 }, uuidv4))}>{t("ut.generate")}</button><Out text={list.join("\n")} /></>);
}
function HashTool() {
  const { t } = useI18n();
  const [s, setS] = useState("ghost");
  const [out, setOut] = useState("");
  useEffect(() => { void Promise.all((["SHA-1", "SHA-256", "SHA-512"] as const).map(async (a) => `${a}: ${await hash(a, s)}`)).then((l) => setOut(l.join("\n"))); }, [s]);
  return (<><Area label={t("ut.input")} value={s} onChange={setS} rows={3} /><Out text={out} /></>);
}
function ColorTool() {
  const { t } = useI18n();
  const [hex, setHex] = useState("#8b5cf6");
  const rgb = hexToRgb(hex);
  return (<>
    <div className="row wrap" style={{ gap: 12, alignItems: "center" }}>
      <input type="color" value={rgb ? hex : "#000000"} onChange={(e) => setHex(e.target.value)} aria-label={t("ut.color")} />
      <input className="mono" value={hex} onChange={(e) => setHex(e.target.value)} aria-label="HEX" />
      <span className="ut-swatch" style={{ background: rgb ? hex : "transparent" }} />
    </div>
    <Out text={rgb ? `HEX  ${hex}\nRGB  rgb(${rgb.join(", ")})\nHSL  hsl(${rgbToHsl(rgb).map((v, i) => (i ? `${v}%` : v)).join(", ")})` : t("ut.invalid")} error={!rgb} />
  </>);
}
function CronTool() {
  const { t } = useI18n();
  const [s, setS] = useState("30 9 * * 1-5");
  const days = t("ut.days").split(",");
  const r = explainCron(s, days);
  return (<><label className="ut-field"><span>cron</span><input className="mono" value={s} onChange={(e) => setS(e.target.value)} /></label><p className="small muted">{t("ut.cronHelp")}</p><Out text={r ?? t("ut.invalid")} error={!r} /></>);
}
function TimeTool() {
  const { t } = useI18n();
  const [s, setS] = useState(() => String(Math.floor(Date.now() / 1000)));
  const iso = epochToIso(s);
  return (<><label className="ut-field"><span>Unix</span><input className="mono" value={s} onChange={(e) => setS(e.target.value)} /></label><button type="button" className="btn small" onClick={() => setS(String(Math.floor(Date.now() / 1000)))}>{t("ut.now")}</button><Out text={iso ? `ISO   ${iso}\nLocal ${new Date(iso).toLocaleString()}` : t("ut.invalid")} error={!iso} /></>);
}
function DiffTool() {
  const { t } = useI18n();
  const [a, setA] = useState("let x = 1;\nconsole.log(x);");
  const [b, setB] = useState("const x = 2;\nconsole.log(x);");
  const d = lineDiff(a, b);
  return (<>
    <div className="ut-two"><Area label={t("ut.before")} value={a} onChange={setA} /><Area label={t("ut.after")} value={b} onChange={setB} /></div>
    <pre className="mono ut-diff">{d.map((l, i) => <span key={i} data-tag={l.tag}>{l.tag} {l.text}{"\n"}</span>)}</pre>
  </>);
}
