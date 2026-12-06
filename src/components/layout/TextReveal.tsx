import { useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { observeOnce } from "../../lib/observer";
import { usePrefersReducedMotion } from "../../lib/scroll";
import { cn } from "../../lib/utils";

type TextRevealProps = {
  text: string;
  split?: "word" | "char";
  className?: string;
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  staggerMs?: number;
  y?: number;
  children?: ReactNode;
};

export function TextReveal({
  text,
  split = "word",
  className,
  as: Tag = "span",
  staggerMs = 35,
  y = 24,
}: TextRevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [state, setState] = useState<"false" | "true" | "done">(() => (reduced ? "done" : "false"));

  useEffect(() => {
    if (reduced) {
      setState("done");
      return;
    }
    const el = ref.current;
    if (!el) return;
    let doneTimer: ReturnType<typeof setTimeout> | undefined;
    const unobserve = observeOnce(
      el,
      () => {
        setState("true");
        doneTimer = setTimeout(() => setState("done"), 1100);
      },
      { threshold: 0.15 },
    );
    return () => {
      unobserve();
      if (doneTimer) clearTimeout(doneTimer);
    };
  }, [reduced]);

  const tokens = useMemo(() => {
    if (split === "char") return Array.from(text);
    return text.split(/(\s+)/).filter((part) => part.length > 0);
  }, [text, split]);

  if (reduced || state === "done") {
    return <Tag className={cn("leading-snug", className)}>{text}</Tag>;
  }

  let animatedIndex = 0;

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={cn("text-reveal-root leading-snug", className)}
      data-revealed={state}
      style={{ "--tr-y": `${y}px` } as CSSProperties}
    >
      {tokens.map((token, idx) => {
        if (/^\s+$/.test(token)) {
          return <span key={idx}>{token}</span>;
        }
        const delayMs = animatedIndex * staggerMs;
        animatedIndex++;
        return (
          <span key={idx} className="inline-block overflow-hidden align-bottom">
            <span
              className="text-reveal-token"
              style={{ "--tr-delay": `${delayMs}ms` } as CSSProperties}
            >
              {token}
            </span>
          </span>
        );
      })}
    </Tag>
  );
}

export type { ElementType };
