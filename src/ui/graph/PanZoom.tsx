import { useCallback, useRef, useState, type PointerEvent, type ReactNode, type WheelEvent } from "react";
import { useI18n } from "../../core/i18n/i18n";

export interface View {
  x: number;
  y: number;
  k: number;
}

/**
 * SVG canvas with mouse-wheel zoom (around the cursor), drag-to-pan and zoom buttons.
 * Children are drawn in world coordinates; `bounds` is used by "fit".
 */
export function PanZoom({
  width,
  height,
  bounds,
  children,
  label,
  className,
  onBackgroundClick,
}: {
  width: number;
  height: number;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  children: ReactNode;
  label: string;
  className?: string;
  onBackgroundClick?: () => void;
}) {
  const { t } = useI18n();
  const fit = useCallback((): View => {
    const w = Math.max(1, bounds.maxX - bounds.minX);
    const h = Math.max(1, bounds.maxY - bounds.minY);
    const raw = Math.min((width - 40) / w, (height - 40) / h);
    // Never start so far out that labels become unreadable; show the top-centre instead.
    const k = Math.min(2, Math.max(0.65, raw));
    const y = k > raw && h * k > height - 40 ? 20 - bounds.minY * k : height / 2 - (bounds.minY + h / 2) * k;
    return { k, x: width / 2 - (bounds.minX + w / 2) * k, y };
  }, [bounds.minX, bounds.minY, bounds.maxX, bounds.maxY, width, height]);
  const [view, setView] = useState<View>(fit);
  const fitKey = `${bounds.minX}|${bounds.minY}|${bounds.maxX}|${bounds.maxY}|${width}|${height}`;
  const lastFit = useRef(fitKey);
  if (lastFit.current !== fitKey) {
    lastFit.current = fitKey;
    setView(fit());
  }
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  const zoomAt = (factor: number, cx: number, cy: number) =>
    setView((v) => {
      const k = Math.min(4, Math.max(0.08, v.k * factor));
      const f = k / v.k;
      return { k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f };
    });

  const onWheel = (e: WheelEvent<SVGSVGElement>) => {
    const r = svg.current!.getBoundingClientRect();
    zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, ((e.clientX - r.left) / r.width) * width, ((e.clientY - r.top) / r.height) * height);
  };
  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest("[data-node]")) return;
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const r = svg.current!.getBoundingClientRect();
    const dx = ((e.clientX - d.x) / r.width) * width;
    const dy = ((e.clientY - d.y) / r.height) * height;
    if (Math.abs(dx) + Math.abs(dy) > 2) d.moved = true;
    d.x = e.clientX;
    d.y = e.clientY;
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) onBackgroundClick?.();
  };

  return (
    <div className={`panzoom ${className ?? ""}`}>
      <div className="panzoom-tools" role="group" aria-label={t("graph.zoom")}>
        <button type="button" className="icon-btn" onClick={() => zoomAt(1.25, width / 2, height / 2)} aria-label={t("graph.zoomIn")} title={t("graph.zoomIn")}>
          +
        </button>
        <button type="button" className="icon-btn" onClick={() => zoomAt(0.8, width / 2, height / 2)} aria-label={t("graph.zoomOut")} title={t("graph.zoomOut")}>
          −
        </button>
        <button type="button" className="icon-btn" onClick={() => setView(fit())} aria-label={t("graph.fit")} title={t("graph.fit")}>
          ⤢
        </button>
      </div>
      <svg
        ref={svg}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        onWheel={onWheel}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>{children}</g>
      </svg>
    </div>
  );
}

export function boundsOf(points: { x: number; y: number }[], pad = 40) {
  if (!points.length) return { minX: 0, minY: 0, maxX: 100, maxY: 100 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}
