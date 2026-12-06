import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { observeOnce } from "../../lib/observer";
import { usePrefersReducedMotion } from "../../lib/scroll";
import { cn } from "../../lib/utils";

type RevealState = "false" | "true" | "done";

type RevealGroupState = {
  inGroup: boolean;
  revealed: boolean;
  delayOffset: number;
};

const RevealContext = createContext<RevealGroupState>({
  inGroup: false,
  revealed: false,
  delayOffset: 0,
});

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** Pixels to translate from below. Default 28. */
  y?: number;
  /** Delay in seconds before animating. Default 0. */
  delay?: number;
  /** Duration in seconds. Default 0.7. */
  duration?: number;
  /** Fraction of element in view (0–1) required to trigger. Default 0.2. */
  amount?: number;
  /** Internal stagger delay injected by RevealGroup. */
  _groupDelay?: number;
};

export function Reveal({
  children,
  className,
  y = 28,
  delay = 0,
  duration = 0.7,
  amount = 0.2,
  _groupDelay = 0,
}: RevealProps) {
  const group = useContext(RevealContext);
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [localState, setLocalState] = useState<RevealState>(() => (reduced ? "done" : "false"));
  const [groupDone, setGroupDone] = useState(false);

  useEffect(() => {
    if (reduced || group.inGroup) return;
    const el = ref.current;
    if (!el) return;
    return observeOnce(el, () => setLocalState("true"), { threshold: amount });
  }, [reduced, group.inGroup, amount]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  const state: RevealState = group.inGroup
    ? groupDone
      ? "done"
      : group.revealed
        ? "true"
        : "false"
    : localState;

  const effectiveDelay = group.inGroup ? _groupDelay + delay : delay;

  const style: CSSProperties | undefined =
    state === "done"
      ? undefined
      : ({
          "--reveal-y": `${y}px`,
          "--reveal-duration": `${duration}s`,
          "--reveal-delay": `${effectiveDelay}s`,
        } as CSSProperties);

  return (
    <div
      ref={ref}
      className={cn("reveal-item", className)}
      data-revealed={state}
      style={style}
      onTransitionEnd={(e) => {
        if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
        if (group.inGroup) setGroupDone(true);
        else setLocalState("done");
      }}
    >
      {children}
    </div>
  );
}

type RevealGroupProps = {
  children: ReactNode;
  className?: string;
  /** Seconds between each child's animation start. Default 0.08. */
  stagger?: number;
  /** Seconds before the first child animates. Default 0.05. */
  delay?: number;
  /** Fraction of group in view (0–1) required to trigger. Default 0.2. */
  amount?: number;
};

export function RevealGroup({
  children,
  className,
  stagger = 0.08,
  delay = 0.05,
  amount = 0.2,
}: RevealGroupProps) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(reduced);

  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    return observeOnce(el, () => setRevealed(true), { threshold: amount });
  }, [reduced, amount]);

  if (reduced) {
    return (
      <RevealContext.Provider value={{ inGroup: true, revealed: true, delayOffset: 0 }}>
        <div className={className}>{children}</div>
      </RevealContext.Provider>
    );
  }

  let index = 0;
  const staggeredChildren = Children.map(children, (child) => {
    if (!isValidElement<RevealProps>(child)) return child;
    const itemDelay = +(delay + index * stagger).toFixed(3);
    index++;
    return cloneElement(child, { _groupDelay: itemDelay });
  });

  return (
    <RevealContext.Provider value={{ inGroup: true, revealed, delayOffset: delay }}>
      <div ref={ref} className={cn(className)}>
        {staggeredChildren}
      </div>
    </RevealContext.Provider>
  );
}
