import { useEffect, useRef, type RefObject } from "react";
import { observeOnce } from "./observer";
import { usePrefersReducedMotion } from "./scroll";

type CountUpOptions = {
  ref: RefObject<HTMLElement | null>;
  target: number;
  duration?: number;
  triggerOnce?: boolean;
};

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

const MIN_STEP_MS = 32;

export function useCountUp({ ref, target, duration = 850, triggerOnce = true }: CountUpOptions): void {
  const reduced = usePrefersReducedMotion();
  const firedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduced) {
      el.textContent = formatNumber(target);
      return;
    }

    if (target <= 0) {
      el.textContent = "0";
      return;
    }

    if (triggerOnce && firedRef.current) {
      el.textContent = formatNumber(target);
      return;
    }

    let rafId = 0;

    const startAnimation = () => {
      if (triggerOnce && firedRef.current) return;
      firedRef.current = true;

      const startTime = performance.now();
      let lastDraw = 0;
      let lastRendered = -1;

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        if (t >= 1 || now - lastDraw >= MIN_STEP_MS) {
          lastDraw = now;
          const current = Math.round(target * easeOutExpo(t));
          if (current !== lastRendered) {
            lastRendered = current;
            el.textContent = formatNumber(current);
          }
        }
        if (t < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
      };

      rafId = requestAnimationFrame(tick);
    };

    const unobserve = observeOnce(el, startAnimation, { threshold: 0.2 });

    return () => {
      unobserve();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduced, ref, target, duration, triggerOnce]);
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString();
}
