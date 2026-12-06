import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../lib/scroll";

export function PointerParallax() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const orb1Ref = useRef<HTMLDivElement | null>(null);
  const orb2Ref = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (reduced) return;
    const el = containerRef.current;
    if (!el) return;

    let rect: DOMRect | null = null;
    let curX = 0;
    let curY = 0;
    let tgtX = 0;
    let tgtY = 0;
    let rafId = 0;

    const step = () => {
      const dx = tgtX - curX;
      const dy = tgtY - curY;
      if (Math.abs(dx) < 0.002 && Math.abs(dy) < 0.002) {
        curX = tgtX;
        curY = tgtY;
        rafId = 0;
      } else {
        curX += dx * 0.1;
        curY += dy * 0.1;
        rafId = requestAnimationFrame(step);
      }

      const orbX = (curX * 36).toFixed(2);
      const orbY = (curY * 24).toFixed(2);
      const cardX = (-curX * 28).toFixed(2);
      const cardY = (-curY * 18).toFixed(2);

      if (orb1Ref.current) {
        orb1Ref.current.style.transform = `translate3d(${orbX}px, ${orbY}px, 0)`;
      }
      if (orb2Ref.current) {
        orb2Ref.current.style.transform = `translate3d(${cardX}px, ${cardY}px, 0)`;
      }
      if (cardRef.current) {
        cardRef.current.style.transform = `translate3d(${cardX}px, ${cardY}px, 0) rotate(8deg)`;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!rect) rect = el.getBoundingClientRect();
      tgtX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      tgtY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      if (!rafId) rafId = requestAnimationFrame(step);
    };

    const invalidateRect = () => {
      rect = null;
    };

    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });

    return () => {
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduced]);

  return (
    <div ref={containerRef} className="hero-parallax-stage absolute inset-0 overflow-hidden">
      <div className="hero-parallax-orb1 pointer-events-none absolute left-[6%] top-[10%]">
        <div
          ref={orb1Ref}
          className="h-96 w-96 rounded-full"
          style={{
            background: "radial-gradient(circle, var(--glow-1) 0%, transparent 68%)",
          }}
        />
      </div>
      <div className="hero-parallax-orb2 pointer-events-none absolute bottom-[10%] right-[8%]">
        <div
          ref={orb2Ref}
          className="h-[28rem] w-[28rem] rounded-full"
          style={{
            background: "radial-gradient(circle, var(--glow-2) 0%, transparent 68%)",
          }}
        />
      </div>
      <div className="hero-parallax-card pointer-events-none absolute left-1/2 top-1/2 -ml-36 -mt-36">
        <div
          ref={cardRef}
          className="h-72 w-72 rounded-[3rem] border border-border bg-panel shadow-xl"
          style={{ transform: "rotate(8deg)" }}
        />
      </div>
    </div>
  );
}
