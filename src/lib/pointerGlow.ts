/**
 * Single shared passive pointermove delegate for all .border-glow-card elements.
 * Avoids attaching React synthetic onPointerEnter/Move/Leave handlers (which
 * trigger Fiber tree walks on every child SVG/path boundary) across 35+ cards.
 */

let installed = false;
let activeCard: HTMLElement | null = null;
let activeRect: DOMRect | null = null;
let nextX = 0;
let nextY = 0;
let lastX = -999;
let lastY = -999;
let rafId = 0;

function flush() {
  rafId = 0;
  if (!activeCard) return;
  const x = Math.round(nextX);
  const y = Math.round(nextY);
  if (Math.abs(x - lastX) < 2 && Math.abs(y - lastY) < 2) return;
  lastX = x;
  lastY = y;
  activeCard.style.setProperty("--gx", `${x}px`);
  activeCard.style.setProperty("--gy", `${y}px`);
}

function invalidateRect() {
  activeRect = null;
}

function onPointerMove(e: PointerEvent) {
  if (e.pointerType === "touch") return;
  const target = e.target;
  if (!(target instanceof Element)) return;

  const card = target.closest<HTMLElement>(".border-glow-card");
  if (!card) {
    activeCard = null;
    activeRect = null;
    return;
  }

  if (card !== activeCard) {
    activeCard = card;
    activeRect = card.getBoundingClientRect();
    lastX = -999;
    lastY = -999;
  } else if (!activeRect) {
    activeRect = card.getBoundingClientRect();
  }

  nextX = e.clientX - activeRect.left;
  nextY = e.clientY - activeRect.top;

  if (!rafId) {
    rafId = requestAnimationFrame(flush);
  }
}

export function ensurePointerGlowDelegate(): void {
  if (installed || typeof window === "undefined") return;

  installed = true;
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("scroll", invalidateRect, { passive: true });
  window.addEventListener("resize", invalidateRect, { passive: true });
}
