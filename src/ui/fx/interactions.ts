// Interaction layer: pointer spotlight + subtle tilt on cards, and viewport reveals.
// One delegated listener for the whole app (no per-card handlers), rAF-throttled, transform/opacity only.

/** Elements that get the pointer spotlight (a soft light that follows the cursor). */
export const SPOT_SELECTOR = ".card, .quick a, .tile, .hero-stat, .aic-list li, .aic-chip, .aic-fav";
/** Small elements that may tilt a little toward the pointer (Full motion only). */
export const TILT_SELECTOR = ".quick a, .tile, .hero-stat, .aic-chip";
/** Blocks revealed when they scroll into view. */
export const REVEAL_SELECTOR = ".page-head, .card, .quick > a, .tile, .hero, .aic-list > li, .aic-roles > li";

const MAX_TILT_DEG = 3;

export function installPointerEffects(root: HTMLElement, motion: () => string): () => void {
  let raf = 0;
  let pending: PointerEvent | null = null;
  let tilted: HTMLElement | null = null;

  const clearTilt = () => {
    if (tilted) {
      tilted.style.removeProperty("--rx");
      tilted.style.removeProperty("--ry");
      tilted = null;
    }
  };
  const apply = () => {
    raf = 0;
    const e = pending;
    pending = null;
    if (!e || !(e.target instanceof Element)) return;
    const spot = e.target.closest<HTMLElement>(SPOT_SELECTOR);
    if (spot && root.contains(spot)) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
      spot.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
    const tilt = motion() === "full" ? e.target.closest<HTMLElement>(TILT_SELECTOR) : null;
    if (tilt !== tilted) clearTilt();
    if (tilt && root.contains(tilt)) {
      const r = tilt.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.setProperty("--rx", `${(-ny * MAX_TILT_DEG).toFixed(2)}deg`);
      tilt.style.setProperty("--ry", `${(nx * MAX_TILT_DEG).toFixed(2)}deg`);
      tilted = tilt;
    }
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pending = e;
    if (!raf) raf = requestAnimationFrame(apply);
  };
  const onLeave = () => clearTilt();
  root.addEventListener("pointermove", onMove, { passive: true });
  root.addEventListener("pointerleave", onLeave);
  return () => {
    cancelAnimationFrame(raf);
    clearTilt();
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerleave", onLeave);
  };
}

/** True when `el` sits inside another reveal target (only the outermost block animates). */
function nested(el: Element, container: Element): boolean {
  let p = el.parentElement;
  while (p && p !== container) {
    if (p.matches(REVEAL_SELECTOR)) return true;
    p = p.parentElement;
  }
  return false;
}

/**
 * Reveals blocks as they enter the viewport: a short rise + fade with a stagger inside each batch.
 * Each element animates once (never replays) and is then left alone. Dialogs, popovers and
 * anything already revealed are skipped. Returns a cleanup function.
 */
export function installReveal(container: HTMLElement, enabled: () => boolean): () => void {
  if (typeof IntersectionObserver !== "function") return () => {};
  const seen = new WeakSet<Element>();
  const io = new IntersectionObserver(
    (entries) => {
      let i = 0;
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target as HTMLElement;
        io.unobserve(el);
        el.style.setProperty("--rv-i", String(Math.min(i++, 8)));
        el.classList.add("rv-in");
        // Remove the helper classes after the animation so hover transforms work normally.
        window.setTimeout(() => el.classList.remove("rv", "rv-in"), 900);
      }
    },
    { root: container, threshold: 0 },
  );
  let scheduled = 0;
  const scan = () => {
    scheduled = 0;
    if (!enabled()) return;
    const list = container.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);
    let n = 0;
    for (const el of list) {
      if (seen.has(el) || el.closest("dialog, .palette, .popover, [role=dialog]") || nested(el, container)) continue;
      seen.add(el);
      if (++n > 300) break;
      el.classList.add("rv");
      io.observe(el);
    }
  };
  const mo = new MutationObserver(() => {
    if (!scheduled) scheduled = requestAnimationFrame(scan);
  });
  mo.observe(container, { childList: true, subtree: true });
  scan();
  return () => {
    cancelAnimationFrame(scheduled);
    mo.disconnect();
    io.disconnect();
  };
}
