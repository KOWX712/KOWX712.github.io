import { useEffect, useRef, type RefObject } from "react";
import { observeOnce } from "./observer";
import { usePrefersReducedMotion } from "./scroll";

type CountUpOptions = {
  ref: RefObject<HTMLElement | null>;
  target: number;
  duration?: number;
  triggerOnce?: boolean;
  animateUpdates?: boolean;
  updateDuration?: number;
};

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

const MIN_STEP_MS = 32;

export function useCountUp({
  ref,
  target,
  duration = 850,
  triggerOnce = true,
  animateUpdates = false,
  updateDuration = 480,
}: CountUpOptions): void {
  const reduced = usePrefersReducedMotion();
  const firedRef = useRef(false);
  const displayedValueRef = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (reduced) {
      displayedValueRef.current = target;
      el.textContent = formatNumber(target);
      return;
    }

    if (target <= 0 && !firedRef.current) {
      displayedValueRef.current = 0;
      el.textContent = "0";
      return;
    }

    let rafId = 0;

    const animateBetween = (from: number, to: number, ms: number) => {
      if (from === to || ms <= 0) {
        displayedValueRef.current = to;
        el.textContent = formatNumber(to);
        return;
      }

      let startTime = -1;
      let lastDraw = -Infinity;
      let lastRendered = Math.round(from);

      const tick = (now: number) => {
        if (startTime < 0) startTime = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / ms));
        if (t >= 1 || now - lastDraw >= MIN_STEP_MS) {
          lastDraw = now;
          const current = t >= 1 ? to : Math.round(from + (to - from) * easeOutExpo(t));
          if (current !== lastRendered || t >= 1) {
            lastRendered = current;
            displayedValueRef.current = current;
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

    if (triggerOnce && firedRef.current) {
      if (animateUpdates) {
        animateBetween(displayedValueRef.current, target, updateDuration);
        return () => {
          if (rafId) cancelAnimationFrame(rafId);
        };
      }

      displayedValueRef.current = target;
      el.textContent = formatNumber(target);
      return;
    }

    const startAnimation = () => {
      if (triggerOnce && firedRef.current) return;
      firedRef.current = true;
      animateBetween(0, target, duration);
    };

    const unobserve = observeOnce(el, startAnimation, { threshold: 0.2 });

    return () => {
      unobserve();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduced, ref, target, duration, triggerOnce, animateUpdates, updateDuration]);
}

function formatNumber(value: number): string {
  return Math.round(value).toLocaleString();
}
