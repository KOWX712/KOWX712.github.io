export type BackendStats = {
  username: string;
  created_at: string;
  repository_count: number;
  total_stars: number;
  followers: number;
  pr_count: number;
  issue_count: number;
  commit_count: number;
  past_year_commit_count: number;
};

export type PlatformStatsResponse<T = BackendStats> = {
  platform: string;
  data: T;
  updated_at: string;
  fetched_at: string;
};

export type GithubStatEventType =
  | "stars"
  | "followers"
  | "repositories"
  | "prs"
  | "issues"
  | "commits";

export type GithubLiveStatKey =
  | "total_stars"
  | "followers"
  | "repository_count"
  | "pr_count"
  | "issue_count"
  | "commit_count";

export type StatChangeEvent<T extends string = GithubStatEventType> = {
  id: number;
  platform: string;
  type: T;
  delta: number;
  data: {
    current: number;
    previous: number;
  };
  timestamp: string;
};

export type StatsSnapshot = {
  stats: BackendStats;
  updatedAt: string | null;
  fetchedAt: string | null;
};

export type StatsResult = {
  stats: BackendStats | null;
  updatedAt?: string | null;
  fetchedAt?: string | null;
  error?: string;
};

export type StatsStreamStatus = "connecting" | "live" | "reconnecting" | "offline";

export const DEFAULT_STATS_PLATFORM = "github";
const DEFAULT_API_BASE = "https://stats.kowx712.cc";

export const GITHUB_EVENT_TYPE_TO_STAT_KEY: Record<GithubStatEventType, GithubLiveStatKey> = {
  stars: "total_stars",
  followers: "followers",
  repositories: "repository_count",
  prs: "pr_count",
  issues: "issue_count",
  commits: "commit_count",
};

type CachedStatsSnapshot = StatsSnapshot & {
  cachedAt: number;
};

const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_KEY = "backend:stats:v1";
const MAX_SEEN_EVENTS = 128;

export function getStatsApiBase(): string {
  const configured = import.meta.env.VITE_STATS_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return import.meta.env.DEV ? "" : DEFAULT_API_BASE;
}

export function getStatsUrl(platform = DEFAULT_STATS_PLATFORM): string {
  return `${getStatsApiBase()}/api/v1/stats?platform=${encodeURIComponent(platform)}`;
}

export function getStatsEventsUrl(platform = DEFAULT_STATS_PLATFORM): string {
  return `${getStatsApiBase()}/api/v1/events?platform=${encodeURIComponent(platform)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function isBackendStats(value: unknown): value is BackendStats {
  if (!isRecord(value)) return false;
  return (
    typeof value.username === "string" &&
    typeof value.created_at === "string" &&
    isFiniteNumber(value.repository_count) &&
    isFiniteNumber(value.total_stars) &&
    isFiniteNumber(value.followers) &&
    isFiniteNumber(value.pr_count) &&
    isFiniteNumber(value.issue_count) &&
    isFiniteNumber(value.commit_count) &&
    isFiniteNumber(value.past_year_commit_count)
  );
}

export function parseStatsResponse(
  raw: unknown,
  expectedPlatform = DEFAULT_STATS_PLATFORM,
): StatsSnapshot | null {
  if (!isRecord(raw)) return null;
  if (raw.platform !== expectedPlatform) return null;
  if (!isBackendStats(raw.data)) return null;

  return {
    stats: raw.data,
    updatedAt: typeof raw.updated_at === "string" ? raw.updated_at : null,
    fetchedAt: typeof raw.fetched_at === "string" ? raw.fetched_at : null,
  };
}

export function isGithubStatEventType(value: unknown): value is GithubStatEventType {
  return typeof value === "string" && value in GITHUB_EVENT_TYPE_TO_STAT_KEY;
}

export function parseStatChangeEvent(
  raw: unknown,
  expectedPlatform = DEFAULT_STATS_PLATFORM,
): StatChangeEvent | null {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }

  if (!isRecord(parsed)) return null;
  if (!isFiniteNumber(parsed.id)) return null;
  if (parsed.platform !== expectedPlatform) return null;
  if (!isGithubStatEventType(parsed.type)) return null;
  if (!isFiniteNumber(parsed.delta)) return null;
  if (!isRecord(parsed.data)) return null;
  if (!isFiniteNumber(parsed.data.current) || !isFiniteNumber(parsed.data.previous)) {
    return null;
  }
  if (typeof parsed.timestamp !== "string" || parsed.timestamp.length === 0) {
    return null;
  }

  return {
    id: parsed.id,
    platform: parsed.platform,
    type: parsed.type,
    delta: parsed.delta,
    data: {
      current: parsed.data.current,
      previous: parsed.data.previous,
    },
    timestamp: parsed.timestamp,
  };
}

export function applyStatChangeEvent(
  stats: BackendStats,
  event: StatChangeEvent,
): BackendStats {
  const key = GITHUB_EVENT_TYPE_TO_STAT_KEY[event.type];
  if (stats[key] === event.data.current) {
    return stats;
  }
  return {
    ...stats,
    [key]: event.data.current,
  };
}

export function getCachedStatsSnapshot(): StatsSnapshot | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) {
      return null;
    }

    const parsed = JSON.parse(cached) as Partial<CachedStatsSnapshot>;
    if (
      typeof parsed.cachedAt === "number" &&
      Date.now() - parsed.cachedAt < CACHE_TTL_MS &&
      isBackendStats(parsed.stats)
    ) {
      return {
        stats: parsed.stats,
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
        fetchedAt: typeof parsed.fetchedAt === "string" ? parsed.fetchedAt : null,
      };
    }
  } catch {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch {
      // Ignore storage failures (e.g. private browsing restrictions)
    }
  }

  return null;
}

export function getCachedStats(): BackendStats | null {
  return getCachedStatsSnapshot()?.stats ?? null;
}

export function saveCachedStatsSnapshot(snapshot: StatsSnapshot): void {
  try {
    const toCache: CachedStatsSnapshot = {
      ...snapshot,
      cachedAt: Date.now(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(toCache));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export type GetBackendStatsOptions = {
  force?: boolean;
  platform?: string;
  signal?: AbortSignal;
};

export async function getBackendStats(
  options: GetBackendStatsOptions = {},
): Promise<StatsResult> {
  const { force = false, platform = DEFAULT_STATS_PLATFORM, signal } = options;

  if (!force && platform === DEFAULT_STATS_PLATFORM) {
    const cached = getCachedStatsSnapshot();
    if (cached) {
      return {
        stats: cached.stats,
        updatedAt: cached.updatedAt,
        fetchedAt: cached.fetchedAt,
      };
    }
  }

  try {
    const response = await fetch(getStatsUrl(platform), {
      signal,
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      let message = `Backend returned ${response.status}`;
      try {
        const errorBody: unknown = await response.json();
        if (isRecord(errorBody) && typeof errorBody.error === "string" && errorBody.error) {
          message = errorBody.error;
        }
      } catch {
        // Non-JSON error response
      }
      return { stats: null, error: message };
    }

    const raw: unknown = await response.json();
    const snapshot = parseStatsResponse(raw, platform);
    if (!snapshot) {
      return { stats: null, error: "Invalid stats payload" };
    }

    if (platform === DEFAULT_STATS_PLATFORM) {
      saveCachedStatsSnapshot(snapshot);
    }

    return {
      stats: snapshot.stats,
      updatedAt: snapshot.updatedAt,
      fetchedAt: snapshot.fetchedAt,
    };
  } catch {
    return { stats: null, error: "Unable to fetch stats" };
  }
}

export type SubscribeStatsEventsOptions = {
  platform?: string;
  onEvent: (event: StatChangeEvent) => void;
  onStatusChange?: (status: StatsStreamStatus) => void;
  onReconnect?: () => void;
};

export function subscribeBackendStatsEvents(
  options: SubscribeStatsEventsOptions,
): () => void {
  const {
    platform = DEFAULT_STATS_PLATFORM,
    onEvent,
    onStatusChange,
    onReconnect,
  } = options;

  if (typeof EventSource === "undefined") {
    onStatusChange?.("offline");
    return () => {};
  }

  let closed = false;
  let hasOpened = false;
  const seenKeys = new Set<string>();

  onStatusChange?.("connecting");

  let es: EventSource;
  try {
    es = new EventSource(getStatsEventsUrl(platform));
  } catch {
    onStatusChange?.("offline");
    return () => {};
  }

  const handleOpen = () => {
    if (closed) return;
    const isReconnect = hasOpened;
    hasOpened = true;
    onStatusChange?.("live");
    if (isReconnect) {
      onReconnect?.();
    }
  };

  const handleStatChange = (event: Event) => {
    if (closed) return;
    const data = "data" in event ? (event as MessageEvent).data : null;
    const parsed = parseStatChangeEvent(data, platform);
    if (!parsed) return;

    const dedupeKey = `${parsed.id}:${parsed.timestamp}:${parsed.platform}:${parsed.type}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    if (seenKeys.size > MAX_SEEN_EVENTS) {
      const oldest = seenKeys.values().next().value;
      if (oldest !== undefined) seenKeys.delete(oldest);
    }

    onEvent(parsed);
  };

  const handleError = () => {
    if (closed) return;
    if (es.readyState === EventSource.CLOSED) {
      onStatusChange?.("offline");
    } else if (hasOpened) {
      onStatusChange?.("reconnecting");
    } else {
      onStatusChange?.("connecting");
    }
  };

  es.addEventListener("open", handleOpen);
  es.addEventListener("stat.change", handleStatChange);
  es.addEventListener("error", handleError);

  return () => {
    closed = true;
    es.removeEventListener("open", handleOpen);
    es.removeEventListener("stat.change", handleStatChange);
    es.removeEventListener("error", handleError);
    es.close();
  };
}
