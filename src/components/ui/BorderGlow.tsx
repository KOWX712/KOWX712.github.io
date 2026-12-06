/**
 * Ultra-lightweight BorderGlow card inspired by
 * https://reactbits.dev/components/border-glow
 *
 * Uses a 1px outer border shell with registered non-inheriting CSS custom
 * properties (--gx/--gy) updated by a single shared passive pointermove
 * delegate. Zero React hover handlers, zero permanent GPU layers, and zero
 * Layerize churn on hover.
 */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { observeOnce } from "../../lib/observer";
import { ensurePointerGlowDelegate } from "../../lib/pointerGlow";
import { usePrefersReducedMotion } from "../../lib/scroll";

interface BorderGlowProps {
  children?: ReactNode;
  className?: string;
  edgeSensitivity?: number;
  glowColor?: string;
  backgroundColor?: string;
  borderRadius?: number;
  glowRadius?: number;
  glowIntensity?: number;
  coneSpread?: number;
  animated?: boolean;
  colors?: string[];
  fillOpacity?: number;
}

const BorderGlow: React.FC<BorderGlowProps> = ({
  children,
  className = "",
  backgroundColor = "var(--background)",
  borderRadius = 28,
  animated = false,
  colors,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [sweeping, setSweeping] = useState(false);

  useEffect(() => {
    ensurePointerGlowDelegate();
  }, []);

  useEffect(() => {
    if (!animated || reduced) return;
    const el = cardRef.current;
    if (!el) return;

    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    const unobserve = observeOnce(
      el,
      () => {
        setSweeping(true);
        fallbackTimer = setTimeout(() => setSweeping(false), 1400);
      },
      { threshold: 0.25 },
    );

    return () => {
      unobserve();
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, [animated, reduced]);

  const customVars: CSSProperties & Record<string, string> = {
    borderRadius: `${borderRadius}px`,
    "--bg-surface": backgroundColor,
  };
  if (colors && colors.length > 0) {
    customVars["--glow-c1"] = colors[0];
    customVars["--glow-c2"] = colors[Math.min(1, colors.length - 1)];
    customVars["--glow-c3"] = colors[Math.min(2, colors.length - 1)];
  }

  return (
    <div ref={cardRef} className="border-glow-card h-full w-full" style={customVars}>
      {sweeping && (
        <span
          aria-hidden="true"
          className="border-glow-sweep"
          onAnimationEnd={() => setSweeping(false)}
        />
      )}
      <div
        className={`border-glow-inner flex flex-col min-h-0 ${className}`}
        style={{ borderRadius: `${Math.max(0, borderRadius - 1)}px` }}
      >
        {children}
      </div>
    </div>
  );
};

export default BorderGlow;
