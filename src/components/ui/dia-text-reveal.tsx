import { useEffect, useMemo, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";
import { observeOnce } from "../../lib/observer";
import { usePrefersReducedMotion } from "../../lib/scroll";
import { cn } from "../../lib/utils";

const DEFAULT_COLORS = ["#c679c4", "#fa3d1d", "#ffb005", "#e1e1fe", "#0358f7"];

function buildSweepGradient(colors: string[], textColor: string): string {
  const n = colors.length;
  const bandStart = 38;
  const bandSpan = 18;
  const stops: string[] = [`${textColor} 0%`, `${textColor} 34%`];

  colors.forEach((c, i) => {
    const pct = n === 1 ? bandStart + bandSpan / 2 : bandStart + (i / (n - 1)) * bandSpan;
    stops.push(`${c} ${pct.toFixed(1)}%`);
  });

  stops.push("transparent 62%", "transparent 100%");
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export interface DiaTextRevealProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "style" | "color"> {
  text: string | string[];
  colors?: string[];
  textColor?: string;
  duration?: number;
  delay?: number;
  repeat?: boolean;
  repeatDelay?: number;
  startOnView?: boolean;
  once?: boolean;
  className?: string;
  fixedWidth?: boolean;
}

export function DiaTextReveal({
  text,
  colors = DEFAULT_COLORS,
  textColor = "var(--foreground)",
  duration = 1.5,
  delay = 0,
  startOnView = true,
  className,
  ...props
}: DiaTextRevealProps) {
  const displayText = Array.isArray(text) ? (text[0] ?? "") : text;
  const reduced = usePrefersReducedMotion();
  const spanRef = useRef<HTMLSpanElement>(null);
  const [phase, setPhase] = useState<"idle" | "sweeping" | "done">(() =>
    reduced ? "done" : startOnView ? "idle" : "sweeping",
  );

  const colorsKey = colors.join(",");
  const gradient = useMemo(
    () => buildSweepGradient(colors, textColor),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [colorsKey, textColor],
  );

  useEffect(() => {
    if (reduced) {
      setPhase("done");
      return;
    }
    if (!startOnView) {
      setPhase("sweeping");
      return;
    }
    const el = spanRef.current;
    if (!el) return;
    return observeOnce(el, () => setPhase("sweeping"), { threshold: 0.1 });
  }, [reduced, startOnView]);

  const isSweeping = !reduced && phase === "sweeping";
  const isWaiting = !reduced && phase === "idle";

  const style: CSSProperties | undefined = isSweeping
    ? ({
        backgroundImage: gradient,
        "--dia-duration": `${duration}s`,
        "--dia-delay": `${delay}s`,
      } as CSSProperties)
    : isWaiting
      ? { opacity: 0 }
      : undefined;

  return (
    <span
      ref={spanRef}
      className={cn(
        "inline-block align-bottom leading-[100%] text-inherit",
        isSweeping && "dia-text-sweeping",
        className,
      )}
      style={style}
      onAnimationEnd={() => setPhase("done")}
      {...props}
    >
      {displayText}
    </span>
  );
}
