import { memo, useEffect, useRef } from "react";
import type { Locale } from "../../data/i18n";
import { copy } from "../../data/i18n";
import { usePrefersReducedMotion } from "../../lib/scroll";
import { Reveal } from "../layout/Reveal";
import { Section } from "../layout/Section";
import { PointerParallax } from "./PointerParallax";
import { DiaTextReveal } from "../ui/dia-text-reveal";

const HeroSubtitle = memo(function HeroSubtitle({ text }: { text: string }) {
  const reduced = usePrefersReducedMotion();
  const typedRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = typedRef.current;
    if (!el) return;

    if (reduced) {
      el.textContent = text;
      return;
    }

    el.textContent = "";
    let i = 0;
    let timerId: ReturnType<typeof setTimeout>;

    const tick = () => {
      i++;
      el.textContent = text.slice(0, i);
      if (i < text.length) {
        timerId = setTimeout(tick, 24);
      }
    };

    timerId = setTimeout(tick, 24);
    return () => clearTimeout(timerId);
  }, [text, reduced]);

  return (
    <p className="relative mx-auto mt-6 max-w-2xl text-base text-foreground-muted sm:text-lg">
      {/* Invisible full text + cursor spacer reserves exact box so typing never reflows or wraps cursor */}
      <span className="invisible" aria-hidden="true">
        {text}
        <span className="inline-block w-1" />
      </span>
      <span className="sr-only">{text}</span>
      <span
        className="absolute inset-0"
        style={{ contain: "layout style" }}
        aria-hidden="true"
      >
        <span ref={typedRef}>{reduced ? text : ""}</span>
        <span className="hero-cursor-blink inline-block h-[1.35em] w-0.5 translate-y-0.5 bg-accent align-text-bottom" />
      </span>
    </p>
  );
});

type HeroSectionProps = {
  locale: Locale;
};

export function HeroSection({ locale }: HeroSectionProps) {
  const t = copy[locale];

  return (
    <Section className="isolate min-h-screen select-none items-center justify-center overflow-hidden text-center [contain:layout_paint]">
      <PointerParallax />
      <Reveal className="relative z-10" duration={0.8}>
        <p className="mb-5 text-sm uppercase tracking-[0.6em] text-accent-muted">Portfolio</p>
        <h1 className="text-6xl font-black text-foreground sm:text-8xl lg:text-9xl">
          <DiaTextReveal
            text={t.heroTitle}
            colors={["#22d3ee", "#818cf8", "#f472b6", "#34d399"]}
          />
        </h1>
        <HeroSubtitle text={t.heroSubtitle} />
      </Reveal>
    </Section>
  );
}
