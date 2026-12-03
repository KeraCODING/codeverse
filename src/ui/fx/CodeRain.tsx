import { useEffect, useRef } from "react";
import type { MotionLevel } from "../../core/settings/schema";
import { columnCount, columnWidth, fpsFor, paletteFor, pxPerSecond, sourceFor, type RainColor, type RainStyle } from "./rainConfig";

export interface CodeRainProps {
  enabled: boolean;
  intensity: number; // 0..1 from module + work mode
  opacity: number; // 5..60 (%)
  speed: number; // 1..10
  density: number; // 1..10
  color: RainColor;
  glow: boolean;
  style: RainStyle;
  motion: MotionLevel;
  light: boolean;
  custom?: string;
}

interface Drop {
  x: number;
  y: number;
  layer: 0 | 1;
  chars: string[];
  speed: number;
  trail: number;
}

const prefersReduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One <canvas> behind the whole interface (pointer-events: none). Draws vertical streams of
 * real code in two depth layers. Never creates DOM nodes per character, caps the frame rate,
 * stops completely while the window is hidden, and draws a single static frame for
 * reduced motion / no animation / OS reduce-motion.
 */
export function CodeRain(p: CodeRainProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(p);
  live.current = p;
  const alpha = p.enabled ? (p.opacity / 100) * p.intensity * (p.light ? 0.6 : 1) : 0;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !p.enabled) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;
    let drops: Drop[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let stopped = false;
    const source = sourceFor(p.style);
    const pick = () => source[(Math.random() * source.length) | 0];
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    const [trailColor, headColor] = paletteFor(p.color, p.light, accent, p.custom);
    const fps = prefersReduced() || p.style === "static" ? 0 : fpsFor(p.motion);
    const colW = columnWidth(p.density);

    const makeChars = () => {
      const out: string[] = [];
      while (out.length < 24) out.push(...pick().split(""));
      return out.slice(0, 24);
    };
    const reset = (d: Drop, top: boolean) => {
      d.y = top ? -Math.random() * h * 0.6 : Math.random() * h;
      d.chars = makeChars();
      d.speed = pxPerSecond(p.speed, d.layer) * (0.75 + Math.random() * 0.5);
      d.trail = 8 + ((Math.random() * 12) | 0);
    };
    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1); // cap: performance over sharpness
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = columnCount(w, p.density);
      drops = Array.from({ length: cols }, (_, i) => {
        const d: Drop = { x: i * colW + colW / 2, y: 0, layer: Math.random() < 0.45 ? 0 : 1, chars: [], speed: 0, trail: 0 };
        reset(d, false);
        return d;
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.textAlign = "center";
      for (const layer of [0, 1] as const) {
        const size = layer === 0 ? 11 : 14;
        const step = size + 3;
        ctx.font = `${size}px "JetBrains Mono", "Cascadia Code", Consolas, monospace`;
        const layerAlpha = layer === 0 ? 0.45 : 1;
        for (const d of drops) {
          if (d.layer !== layer) continue;
          for (let i = 0; i < d.trail; i++) {
            const y = d.y - i * step;
            if (y < -step || y > h + step) continue;
            const ch = d.chars[(i + ((d.y / step) | 0)) % d.chars.length];
            if (i === 0) {
              ctx.globalAlpha = layerAlpha;
              ctx.fillStyle = headColor;
              if (p.glow && layer === 1) {
                ctx.shadowColor = trailColor;
                ctx.shadowBlur = 8;
              }
              ctx.fillText(ch, d.x, y);
              ctx.shadowBlur = 0;
            } else {
              ctx.globalAlpha = layerAlpha * (1 - i / d.trail) * 0.8;
              ctx.fillStyle = trailColor;
              ctx.fillText(ch, d.x, y);
            }
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      if (stopped) return;
      raf = requestAnimationFrame(tick);
      if (now - last < 1000 / fps) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      if (live.current.intensity === 0) return; // hidden on this screen: no drawing work
      for (const d of drops) {
        d.y += d.speed * dt;
        if (d.y - d.trail * 17 > h) reset(d, true);
      }
      draw();
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (fps > 0 && !document.hidden) raf = requestAnimationFrame(tick);
    };

    // Scroll parallax: the content scrolls, the streams shift slightly in the opposite depth.
    const main = document.querySelector<HTMLElement>(".main");
    let lastScroll = main?.scrollTop ?? 0;
    const onScroll = () => {
      const top = main?.scrollTop ?? 0;
      const dy = top - lastScroll;
      lastScroll = top;
      if (fps === 0) return;
      for (const d of drops) d.y -= dy * (d.layer === 0 ? 0.06 : 0.14);
    };
    const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : start());
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });

    ro.observe(canvas);
    resize();
    draw(); // static frame (also the fallback for reduced motion)
    start();
    main?.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      main?.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [p.enabled, p.speed, p.density, p.color, p.glow, p.style, p.motion, p.light, p.custom]);

  if (!p.enabled) return null;
  return <canvas ref={ref} className="code-rain" aria-hidden="true" style={{ opacity: alpha }} />;
}
