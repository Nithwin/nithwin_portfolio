/**
 * useScrollProgress — Lightweight global scroll state shared across components.
 *
 * Returns:
 *  - scrollY      : smoothed scroll position (damped lerp, Lenis-like feel)
 *  - rawScrollY   : raw window.scrollY (no lerp)
 *  - velocity     : scroll velocity px/frame (positive = scrolling down)
 *  - sectionProgress(id) : scroll progress 0–1 through the named section
 *
 * Uses a module-level singleton RAF so all consumers share one loop.
 * Respects prefers-reduced-motion (instantly jumps, no lerp).
 */

const prefersReducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Module-level shared state
let _smoothY = 0;
let _rawY = 0;
let _velocity = 0;
let _prevRawY = 0;
let _rafId = null;
const _listeners = new Set();

function tick() {
  _rawY = window.scrollY;
  _velocity = _rawY - _prevRawY;
  _prevRawY = _rawY;

  if (prefersReducedMotion) {
    _smoothY = _rawY;
  } else {
    _smoothY += (_rawY - _smoothY) * 0.1;
  }

  _listeners.forEach((fn) => fn(_smoothY, _rawY, _velocity));
  _rafId = requestAnimationFrame(tick);
}

function startLoop() {
  if (!_rafId) {
    _prevRawY = window.scrollY;
    _smoothY = window.scrollY;
    _rawY = window.scrollY;
    _rafId = requestAnimationFrame(tick);
  }
}

function stopLoop() {
  if (_rafId) {
    cancelAnimationFrame(_rafId);
    _rafId = null;
  }
}

export function subscribeScroll(fn) {
  _listeners.add(fn);
  startLoop();
  return () => {
    _listeners.delete(fn);
    if (_listeners.size === 0) stopLoop();
  };
}

/**
 * Returns scroll progress (0–1) of an element through the viewport.
 * 0 = element's top at viewport bottom (just entering)
 * 1 = element's bottom at viewport top (just leaving)
 */
export function getSectionProgress(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const totalTravel = vh + rect.height;
  const traveled = vh - rect.top;
  return Math.min(1, Math.max(0, traveled / totalTravel));
}

/**
 * Returns how far scroll has entered a section from the top (0–1):
 * 0 = section top is at viewport bottom
 * 1 = section top has scrolled to 20% from viewport top
 */
export function getSectionEnterProgress(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  // Starts when top enters at 90% of viewport, finishes at 20% of viewport
  const start = vh * 0.9;
  const end = vh * 0.2;
  return Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
}
