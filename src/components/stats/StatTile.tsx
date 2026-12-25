import { useRef } from "react";
import { useCountUp } from "../../lib/countUp";
import BorderGlow from "../ui/BorderGlow";

export type StatDeltaFeedback = {
  delta: number;
  pulseKey: number;
};

type StatTileProps = {
  label: string;
  target: number;
  duration?: number;
  suffix?: string;
  highlight?: boolean;
  liveDelta?: StatDeltaFeedback | null;
};

function formatDelta(delta: number): string {
  return `${delta > 0 ? "+" : ""}${delta.toLocaleString()}`;
}

export function StatTile({
  label,
  target,
  duration = 850,
  suffix = "",
  highlight = false,
  liveDelta = null,
}: StatTileProps) {
  const numberRef = useRef<HTMLSpanElement | null>(null);

  useCountUp({ ref: numberRef, target, duration, animateUpdates: true });

  const formattedTarget = Math.round(target).toLocaleString();
  const showDelta = liveDelta !== null && liveDelta.delta !== 0;
  const isPositive = showDelta && liveDelta.delta > 0;

  return (
    <BorderGlow
      className="flex flex-col items-start gap-2 p-5 sm:p-6"
      borderRadius={16}
      animated={highlight}
      pulseKey={liveDelta?.pulseKey ?? 0}
    >
      {showDelta && (
        <span
          key={liveDelta.pulseKey}
          data-stat-delta={liveDelta.delta}
          aria-hidden="true"
          className={`stat-delta-badge pointer-events-none absolute top-2.5 right-2.5 inline-flex select-none items-center rounded-full border px-2 py-0.5 text-[0.6875rem] font-semibold tracking-normal tabular-nums sm:top-3.5 sm:right-3.5 sm:px-2.5 sm:text-xs ${
            isPositive
              ? "border-positive/30 bg-positive-surface text-positive"
              : "border-negative/30 bg-negative-surface text-negative"
          }`}
        >
          {formatDelta(liveDelta.delta)}
        </span>
      )}
      <span className="text-3xl font-black tracking-tight text-foreground tabular-nums sm:text-5xl">
        <span className="relative inline-block" style={{ contain: "layout style" }}>
          <span className="invisible" aria-hidden="true">
            {formattedTarget}
          </span>
          <span ref={numberRef} className="absolute inset-0">
            0
          </span>
        </span>
        {suffix}
      </span>
      <span className="text-[0.65rem] uppercase tracking-[0.35em] text-foreground-muted sm:text-xs">
        {label}
      </span>
    </BorderGlow>
  );
}
