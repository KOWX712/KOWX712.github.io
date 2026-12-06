import { Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "../../data/i18n";
import { getProjectUrl, type Project } from "../../data/projects";
import { getCachedRepoStats, getRepoStats, type RepoStats } from "../../lib/github";
import { observeOnce } from "../../lib/observer";
import { useCountUp } from "../../lib/countUp";
import BorderGlow from "../ui/BorderGlow";

type ProjectCardProps = {
  project: Project;
  locale: Locale;
  featured?: boolean;
};

export function ProjectCard({ project, locale, featured = false }: ProjectCardProps) {
  const [stats, setStats] = useState<RepoStats>(
    () => getCachedRepoStats(project.owner, project.repo) ?? { stars: null },
  );
  const projectUrl = getProjectUrl(project);
  const cardRef = useRef<HTMLAnchorElement | null>(null);
  const starNumberRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (stats.stars !== null) return;
    const el = cardRef.current;
    if (!el) return;

    let cancelled = false;
    const unobserve = observeOnce(
      el,
      () => {
        getRepoStats(project.owner, project.repo).then((nextStats) => {
          if (!cancelled) {
            setStats(nextStats);
          }
        });
      },
      { threshold: 0, rootMargin: "400px" },
    );

    return () => {
      cancelled = true;
      unobserve();
    };
  }, [project.owner, project.repo, stats.stars]);

  useCountUp({
    ref: starNumberRef,
    target: stats.stars ?? 0,
    triggerOnce: true,
  });

  const formattedStars = stats.stars !== null ? Math.round(stats.stars).toLocaleString() : "";

  return (
    <BorderGlow className="min-h-56 w-full" borderRadius={28} animated={featured}>
      <a
        ref={cardRef}
        className="group relative flex min-h-56 flex-1 flex-col justify-between overflow-hidden p-5 text-left"
        href={projectUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`${project.name} on GitHub`}
      >
        {project.icon && (
          <img
            src={project.icon}
            alt=""
            aria-hidden="true"
            width={160}
            height={160}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute right-4 bottom-4 z-0 h-2/3 w-auto opacity-15"
          />
        )}
        <div className="relative z-10">
          <div className="flex items-start justify-between gap-4">
            <h3 className={featured ? "text-2xl font-black text-foreground" : "text-xl font-bold text-foreground"}>
              {project.name}
            </h3>
            {stats.stars === null ? null : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs text-foreground-muted tabular-nums">
                <Star className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative inline-block" style={{ contain: "layout style" }}>
                  <span className="invisible" aria-hidden="true">
                    {formattedStars}
                  </span>
                  <span ref={starNumberRef} className="absolute inset-0">
                    0
                  </span>
                </span>
              </span>
            )}
          </div>
          <p className="mt-5 text-sm leading-6 text-foreground-muted">{project.description[locale]}</p>
        </div>
        <p className="mt-8 text-sm font-semibold text-accent">
          {project.owner}/{project.repo}
        </p>
      </a>
    </BorderGlow>
  );
}
