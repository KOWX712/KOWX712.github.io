import { useEffect, useRef, useState } from "react";
import type { Locale } from "../../data/i18n";
import { copy } from "../../data/i18n";
import { fallbackStats } from "../../data/stats";
import {
  GITHUB_EVENT_TYPE_TO_STAT_KEY,
  applyStatChangeEvent,
  getBackendStats,
  getCachedStatsSnapshot,
  saveCachedStatsSnapshot,
  subscribeBackendStatsEvents,
  type BackendStats,
  type GithubLiveStatKey,
  type GithubStatEventType,
  type StatChangeEvent,
  type StatsSnapshot,
} from "../../lib/backend-stats";
import { Section } from "../layout/Section";
import { StatTile, type StatDeltaFeedback } from "./StatTile";

const DELTA_DISPLAY_MS = 7500;

type DisplayedEventType = Exclude<GithubStatEventType, "issues">;

type LiveOverride = {
  value: number;
  timestampMs: number;
};

function isDisplayedEventType(type: GithubStatEventType): type is DisplayedEventType {
  return type !== "issues";
}

function yearsSince(dateStr: string): number {
  const ms = Date.now() - new Date(dateStr).getTime();
  return Math.max(0, Math.floor(ms / (1000 * 60 * 60 * 24 * 365.25)));
}

function parseTimestampMs(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

function getInitialSnapshot(): StatsSnapshot {
  return (
    getCachedStatsSnapshot() ?? {
      stats: fallbackStats,
      updatedAt: null,
      fetchedAt: null,
    }
  );
}

type StatsStripProps = {
  locale: Locale;
};

export function StatsStrip({ locale }: StatsStripProps) {
  const labels = copy[locale].statsStrip;

  const [snapshot, setSnapshot] = useState<StatsSnapshot>(getInitialSnapshot);
  const [tileDeltas, setTileDeltas] = useState<
    Partial<Record<DisplayedEventType, StatDeltaFeedback>>
  >({});

  const latestSnapshotRef = useRef<StatsSnapshot>(snapshot);
  const pulseCounterRef = useRef(0);
  const deltaTimersRef = useRef<Map<DisplayedEventType, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const liveOverridesRef = useRef<Map<GithubLiveStatKey, LiveOverride>>(new Map());

  useEffect(() => {
    let cancelled = false;
    let activeController: AbortController | null = null;
    const deltaTimers = deltaTimersRef.current;

    const fetchLatestSnapshot = () => {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      getBackendStats({ force: true, signal: controller.signal }).then((result) => {
        if (cancelled || !result.stats) return;

        const snapshotTimeMs = parseTimestampMs(result.fetchedAt ?? result.updatedAt) ?? 0;
        const mergedStats: BackendStats = { ...result.stats };
        let mergedUpdatedAt = result.updatedAt ?? null;
        let mergedFetchedAt = result.fetchedAt ?? null;

        for (const [key, override] of liveOverridesRef.current.entries()) {
          if (override.timestampMs >= snapshotTimeMs) {
            mergedStats[key] = override.value;
            const overrideIso = new Date(override.timestampMs).toISOString();
            if ((parseTimestampMs(mergedUpdatedAt) ?? 0) < override.timestampMs) {
              mergedUpdatedAt = overrideIso;
            }
            if ((parseTimestampMs(mergedFetchedAt) ?? 0) < override.timestampMs) {
              mergedFetchedAt = overrideIso;
            }
          } else {
            liveOverridesRef.current.delete(key);
          }
        }

        const nextSnapshot: StatsSnapshot = {
          stats: mergedStats,
          updatedAt: mergedUpdatedAt,
          fetchedAt: mergedFetchedAt,
        };

        latestSnapshotRef.current = nextSnapshot;
        saveCachedStatsSnapshot(nextSnapshot);
        setSnapshot(nextSnapshot);
      });
    };

    const handleLiveEvent = (event: StatChangeEvent) => {
      if (cancelled) return;

      console.info(
        `[stats] ${event.platform} ${event.type}: ${event.delta > 0 ? "+" : ""}${event.delta}`,
        event.data,
      );

      const statKey = GITHUB_EVENT_TYPE_TO_STAT_KEY[event.type];
      const eventTimestampMs = parseTimestampMs(event.timestamp) ?? Date.now();
      liveOverridesRef.current.set(statKey, {
        value: event.data.current,
        timestampMs: eventTimestampMs,
      });

      const nextStats = applyStatChangeEvent(latestSnapshotRef.current.stats, event);
      const nextSnapshot: StatsSnapshot = {
        stats: nextStats,
        updatedAt: event.timestamp,
        fetchedAt: event.timestamp,
      };
      latestSnapshotRef.current = nextSnapshot;
      saveCachedStatsSnapshot(nextSnapshot);
      setSnapshot(nextSnapshot);

      if (event.delta === 0 || !isDisplayedEventType(event.type)) return;

      const eventType = event.type;
      const nextPulseKey = ++pulseCounterRef.current;

      const existingTimer = deltaTimers.get(eventType);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      setTileDeltas((prev) => {
        const previous = prev[eventType];
        const sameDirection =
          previous !== undefined && Math.sign(previous.delta) === Math.sign(event.delta);
        const aggregatedDelta = sameDirection ? previous.delta + event.delta : event.delta;
        return {
          ...prev,
          [eventType]: {
            delta: aggregatedDelta,
            pulseKey: nextPulseKey,
          },
        };
      });

      const timer = setTimeout(() => {
        deltaTimers.delete(eventType);
        setTileDeltas((prev) => {
          if (prev[eventType]?.pulseKey !== nextPulseKey) return prev;
          const next = { ...prev };
          delete next[eventType];
          return next;
        });
      }, DELTA_DISPLAY_MS);
      deltaTimers.set(eventType, timer);
    };

    fetchLatestSnapshot();

    const unsubscribe = subscribeBackendStatsEvents({
      onEvent: handleLiveEvent,
      onStatusChange: (status) => {
        if (cancelled) return;
        console.info(`[stats] stream: ${status}`);
      },
      onReconnect: () => {
        if (cancelled) return;
        fetchLatestSnapshot();
      },
    });

    return () => {
      cancelled = true;
      activeController?.abort();
      unsubscribe();
      for (const timer of deltaTimers.values()) {
        clearTimeout(timer);
      }
      deltaTimers.clear();
    };
  }, []);

  const { stats } = snapshot;
  const yearsBuilding = yearsSince(stats.created_at);

  return (
    <Section className="gap-6 py-16 sm:py-20">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatTile label={labels.yearsBuilding} target={yearsBuilding} suffix="+" />
        <StatTile
          label={labels.followers}
          target={stats.followers}
          suffix=""
          liveDelta={tileDeltas.followers ?? null}
        />
        <StatTile
          label={labels.repositories}
          target={stats.repository_count}
          suffix=""
          liveDelta={tileDeltas.repositories ?? null}
        />
        <StatTile
          label={labels.totalStars}
          target={stats.total_stars}
          suffix=""
          highlight
          liveDelta={tileDeltas.stars ?? null}
        />
        <StatTile
          label={labels.pullRequests}
          target={stats.pr_count}
          suffix=""
          liveDelta={tileDeltas.prs ?? null}
        />
        <StatTile
          label={labels.commits}
          target={stats.commit_count}
          suffix=""
          liveDelta={tileDeltas.commits ?? null}
        />
      </div>
    </Section>
  );
}
