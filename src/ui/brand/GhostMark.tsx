import { useId, type ReactNode } from "react";
import heroUrl from "../../assets/brand/ghost-hero.webp";

/**
 * GhostCoder brand mark: hooded ghost, violet eyes, glowing </>.
 * Sizes ≤ 32 px use the pixel-grid variant (no glow), larger ones the full mark.
 * Source artwork lives in brand/source; keep the two in sync.
 */
export function GhostMark({ size = 28, title }: { size?: number; title?: string }) {
  const id = useId().replace(/:/g, "");
  const a11y = title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const };
  if (size <= 32) {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" className="ghost-mark" {...a11y}>
        <rect width="16" height="16" rx="3.5" fill="#0a0520" />
        <path d="M8 1.2C4.6 1.6 3 4.6 3 8c0 2.6-.8 4.6-1.8 6.6V16h13.6v-1.4C13.8 12.6 13 10.6 13 8c0-3.4-1.6-6.4-5-6.8Z" fill="#3b1f93" />
        <path d="M8 3.6c-2.2 0-3.3 1.8-3.3 3.6 0 1.8 1.4 3 3.3 3s3.3-1.2 3.3-3c0-1.8-1.1-3.6-3.3-3.6Z" fill="#05020d" />
        <path className="ghost-eyes" d="M5.4 6.5 7.4 7.4 7.1 8.1C6.2 8.1 5.6 7.5 5.4 6.5ZM10.6 6.5 8.6 7.4 8.9 8.1C9.8 8.1 10.4 7.5 10.6 6.5Z" fill="#e9dcff" />
        <g fill="none" stroke="#fff" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5.3 10.9 3.5 12.6 5.3 14.3" />
          <path d="M8.9 10.4 7.1 14.8" />
          <path d="M10.7 10.9 12.5 12.6 10.7 14.3" />
        </g>
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="ghost-mark" {...a11y}>
      <defs>
        <radialGradient id={`${id}bg`} cx="50%" cy="42%" r="70%">
          <stop offset="0" stopColor="#1d0f45" />
          <stop offset="0.55" stopColor="#0b0620" />
          <stop offset="1" stopColor="#030208" />
        </radialGradient>
        <linearGradient id={`${id}hood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3a1f8c" />
          <stop offset="0.45" stopColor="#1c0f4d" />
          <stop offset="1" stopColor="#0a0522" />
        </linearGradient>
        <linearGradient id={`${id}rim`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5aa0ff" />
          <stop offset="0.6" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={`${id}tile`}>
          <rect width="64" height="64" rx="14" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}tile)`}>
        <rect width="64" height="64" fill={`url(#${id}bg)`} />
        <path d="M32 5C19.5 7 12.5 19 12.5 32.5c0 9-3 16.5-7 24V64h53v-7.5c-4-7.5-7-15-7-24C51.5 19 44.5 7 32 5Z" fill={`url(#${id}hood)`} />
        <path d="M32 5C44.5 7 51.5 19 51.5 32.5c0 9 3 16.5 7 24" fill="none" stroke={`url(#${id}rim)`} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M32 15.5c-8 0-12.8 7.2-12.8 15 0 7.6 5.6 13 12.8 13s12.8-5.4 12.8-13c0-7.8-4.8-15-12.8-15Z" fill="#030108" />
        <g className="ghost-eyes" fill="#e4d4ff" filter={`url(#${id}glow)`}>
          <path d="M22.6 28.2 30 31.4l-.9 1.8c-3 .2-5.4-1.6-6.5-5Z" />
          <path d="M41.4 28.2 34 31.4l.9 1.8c3 .2 5.4-1.6 6.5-5Z" />
        </g>
        <g fill="none" stroke="#f3ecff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${id}glow)`}>
          <path d="M22.5 44.5 15 51l7.5 6.5" />
          <path d="M35.3 42.5 28.7 59.5" />
          <path d="M41.5 44.5 49 51l-7.5 6.5" />
        </g>
      </g>
      <rect x="0.5" y="0.5" width="63" height="63" rx="13.5" fill="none" stroke="#8b5cf6" strokeOpacity="0.35" />
    </svg>
  );
}

/** Line-art glyph (hood + </>) in currentColor, for quiet places such as empty states. */
export function GhostGlyph({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.2C7.4 2.9 4.9 7 4.9 12c0 3.4-1 6.2-2.4 9M12 2.2c4.6.7 7.1 4.8 7.1 9.8 0 3.4 1 6.2 2.4 9" />
      <path d="M12 5.9c-3 0-4.8 2.6-4.8 5.4 0 2.8 2.1 4.7 4.8 4.7s4.8-1.9 4.8-4.7c0-2.8-1.8-5.4-4.8-5.4Z" />
      <path d="m8.6 10.3 2.3 1M15.4 10.3l-2.3 1" />
      <path d="M9.2 17.6 7.2 19.4l2 1.8M13 17l-2 5.2M14.8 17.6l2 1.8-2 1.8" />
    </svg>
  );
}

/** The mascot illustration, on its own dark stage so it reads in light and dark themes. */
export function GhostHero({ size = 220, className = "" }: { size?: number; className?: string }) {
  return (
    <div className={`ghost-hero ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <img src={heroUrl} alt="" width={size} height={size} decoding="async" draggable={false} />
    </div>
  );
}

/** Brand loading indicator: the mark with softly pulsing eyes. */
export function BrandLoader({ label }: { label: string }) {
  return (
    <div className="brand-loader" role="status" aria-live="polite">
      <GhostMark size={40} />
      <span>{label}</span>
      <div className="skeleton" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

/** Empty state with the quiet brand glyph. */
export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="empty-state">
      <GhostGlyph />
      <p>{children}</p>
    </div>
  );
}
