import { useEffect, useRef } from "react";
import type { SkillGroup } from "../../data/skills";
import type { Locale } from "../../data/i18n";
import { usePrefersReducedMotion } from "../../lib/scroll";
import BorderGlow from "../ui/BorderGlow";

type SkillGridProps = {
  groups: SkillGroup[];
  locale: Locale;
};

export function SkillGrid({ groups, locale }: SkillGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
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
    let lastX = -999;
    let lastY = -999;
    let initialized = false;
    let rafId = 0;

    const tick = () => {
      const dx = tgtX - curX;
      const dy = tgtY - curY;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
        curX = tgtX;
        curY = tgtY;
        rafId = 0;
      } else {
        curX += dx * 0.16;
        curY += dy * 0.16;
        rafId = requestAnimationFrame(tick);
      }

      const rx = Math.round(curX);
      const ry = Math.round(curY);
      if (Math.abs(rx - lastX) >= 3 || Math.abs(ry - lastY) >= 3) {
        lastX = rx;
        lastY = ry;
        el.style.setProperty("--sx", `${rx}px`);
        el.style.setProperty("--sy", `${ry}px`);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (!rect) rect = el.getBoundingClientRect();
      tgtX = e.clientX - rect.left;
      tgtY = e.clientY - rect.top;

      if (!initialized) {
        initialized = true;
        curX = tgtX;
        curY = tgtY;
        lastX = Math.round(curX);
        lastY = Math.round(curY);
        el.style.setProperty("--sx", `${lastX}px`);
        el.style.setProperty("--sy", `${lastY}px`);
      }

      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerLeave = () => {
      rect = null;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const invalidateRect = () => {
      rect = null;
    };

    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });

    return () => {
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduced]);

  return (
    <div
      ref={containerRef}
      className="skill-grid-panel relative overflow-hidden rounded-4xl border border-border bg-panel p-4 sm:p-6 [contain:layout_paint]"
    >
      <div className="space-y-8">
        {groups.map((group) => (
          <div key={group.id}>
            <h3 className="mb-4 text-sm uppercase tracking-[0.35em] text-foreground-subtle">
              {group.title[locale]}
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {group.skills.map((skill) => (
                <BorderGlow key={skill.name} className="p-4" borderRadius={20} fillOpacity={0.04}>
                  <div className="text-left">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-surface p-2 text-accent-muted">
                      {skill.Icon ? (
                        <skill.Icon size={32} />
                      ) : skill.iconPath ? (
                        <img
                          src={skill.iconPath}
                          alt=""
                          aria-hidden="true"
                          width={32}
                          height={32}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                      ) : null}
                    </span>
                    <span className="mt-4 block text-sm font-semibold text-foreground">{skill.name}</span>
                  </div>
                </BorderGlow>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
