import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../lib/scroll";

export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    if (typeof CSS !== "undefined" && CSS.supports("animation-timeline", "scroll()")) {
      // Driven natively on the compositor via CSS animation-timeline: scroll(root block)
      return;
    }

    const bar = barRef.current;
    if (!bar) return;

    let maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    const onResize = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      onScroll();
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduced]);

  return (
    <div
      className="scroll-progress-bar pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5 origin-left bg-accent/70"
      ref={barRef}
      aria-hidden="true"
    />
  );
}
