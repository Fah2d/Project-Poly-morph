// Typed localStorage wrapper for progress, session history, and today's picks.
// Client-only. Every access tolerates missing, blocked, or corrupted storage, and
// older schema versions are migrated forward.
import { z } from "zod";
import type { DailyPicks, Progress, Resource, Session } from "./types";
import { levelUpsFor, type LevelUp } from "./xp.ts";

const KEY = "levelread:progress";
export const PROGRESS_VERSION = 2;

const SessionSchema = z.object({
  id: z.string(),
  date: z.string(),
  domainId: z.string(),
  resourceId: z.string(),
  resourceTitle: z.string(),
  xp: z.object({ quiz: z.number(), explain: z.number(), friend: z.number(), bonus: z.number() }),
  totalXp: z.number(),
  completed: z.boolean(),
});

const ResourceSchema = z.object({
  id: z.string(),
  domainId: z.string(),
  title: z.string(),
  url: z.string(),
  source: z.enum(["wikipedia", "devto", "hackernews", "reddit", "web"]),
  summary: z.string(),
  wordCount: z.number(),
  readMinutes: z.number(),
});

const PicksSchema = z.object({
  date: z.string(),
  domainIds: z.array(z.string()),
  resources: z.record(z.string(), z.array(ResourceSchema)),
});

const XpSchema = z.number().nonnegative();

/**
 * Only the outer shape must be valid. Entries are checked one by one in `parse`, so a single
 * bad session, XP value, or stale picks cache is dropped instead of wiping all progress.
 */
const ProgressShapeSchema = z.object({
  version: z.literal(PROGRESS_VERSION),
  domainXp: z.record(z.string(), z.unknown()),
  sessions: z.array(z.unknown()),
  picks: z.unknown(),
});

/** Upgrades older saved data one version at a time. */
const MIGRATIONS: Record<number, (data: Record<string, unknown>) => Record<string, unknown>> = {
  1: (v1) => ({ ...v1, version: 2, picks: null }), // v2 added today's picks
};

const EMPTY: Progress = { version: PROGRESS_VERSION, domainXp: {}, sessions: [], picks: null };

let cachedRaw: string | null | undefined;
let cachedProgress: Progress = EMPTY;
const listeners = new Set<() => void>();
const levelUpListeners = new Set<(ups: LevelUp[]) => void>();

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string): Progress | null {
  try {
    let data = JSON.parse(raw) as Record<string, unknown>;
    while (typeof data?.version === "number" && data.version < PROGRESS_VERSION && MIGRATIONS[data.version]) {
      data = MIGRATIONS[data.version](data);
    }
    const shape = ProgressShapeSchema.safeParse(data);
    if (!shape.success) return null;
    const { domainXp, sessions, picks } = shape.data;
    return {
      version: PROGRESS_VERSION,
      domainXp: Object.fromEntries(
        Object.entries(domainXp).flatMap(([id, xp]) => {
          const ok = XpSchema.safeParse(xp);
          return ok.success ? [[id, ok.data]] : [];
        }),
      ),
      sessions: sessions.flatMap((s) => {
        const ok = SessionSchema.safeParse(s);
        return ok.success ? [ok.data] : [];
      }),
      // Picks are only a cache of today's choices; if they don't parse, they are refetched.
      picks: PicksSchema.nullable().catch(null).parse(picks ?? null),
    };
  } catch {
    return null;
  }
}

/** Current progress; returns the same object until storage changes (safe for useSyncExternalStore). */
export function loadProgress(): Progress {
  const raw = readRaw();
  if (raw === cachedRaw) return cachedProgress;
  cachedRaw = raw;
  if (!raw) return (cachedProgress = EMPTY);
  const progress = parse(raw);
  if (progress) return (cachedProgress = progress);

  // Move the bad value aside (once) so it can be inspected, and start fresh.
  try {
    window.localStorage.setItem(`${KEY}:corrupt:${Date.now()}`, raw);
  } catch {
    // storage full or blocked; drop the copy
  }
  try {
    window.localStorage.removeItem(KEY);
    cachedRaw = null;
  } catch {
    // blocked; the cache still returns EMPTY for this raw value
  }
  return (cachedProgress = EMPTY);
}

export function getServerProgress(): Progress {
  return EMPTY;
}

function saveProgress(progress: Progress): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    return false;
  }
  listeners.forEach((l) => l());
  return true;
}

export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener(); // other tabs
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Called with the domain and/or overall level-ups each time a session raises a level. */
export function subscribeLevelUps(listener: (ups: LevelUp[]) => void): () => void {
  levelUpListeners.add(listener);
  return () => levelUpListeners.delete(listener);
}

export function findCompletedSession(progress: Progress, resourceId: string): Session | undefined {
  return progress.sessions.find((s) => s.resourceId === resourceId && s.completed);
}

export interface CompletedSession {
  session: Session;
  /** False if storage was full or blocked, so the XP was not kept. */
  saved: boolean;
}

/**
 * Records a finished session, adds its XP to the domain, and announces any level-ups.
 * If this resource was already completed, returns that session unchanged.
 */
export function completeSession(session: Session): CompletedSession {
  const progress = loadProgress();
  const existing = findCompletedSession(progress, session.resourceId);
  if (existing) return { session: existing, saved: true };
  const ups = levelUpsFor(progress.domainXp, session.domainId, session.totalXp);
  const saved = saveProgress({
    ...progress,
    domainXp: { ...progress.domainXp, [session.domainId]: (progress.domainXp[session.domainId] ?? 0) + session.totalXp },
    sessions: [...progress.sessions, session],
  });
  if (saved && ups.length) levelUpListeners.forEach((l) => l(ups));
  return { session, saved };
}

/** Clears XP and session history. Today's picks are kept; they aren't progress. */
export function resetProgress(): void {
  saveProgress({ ...EMPTY, picks: loadProgress().picks });
}

// --- Today's picks ---

/** Today's picks, or null if none were saved today. */
export function getTodaysPicks(progress: Progress, date: string): DailyPicks | null {
  return progress.picks?.date === date ? progress.picks : null;
}

/**
 * Saves today's domain picks (only the first time today, so they stay stable all day).
 * Resources already cached today, e.g. from opening a domain page first, are kept.
 */
export function saveDomainPicks(date: string, domainIds: string[]): void {
  const progress = loadProgress();
  const picks = getTodaysPicks(progress, date);
  if (picks?.domainIds.length) return;
  saveProgress({ ...progress, picks: { date, domainIds, resources: picks?.resources ?? {} } });
}

export function saveResourcePicks(date: string, domainId: string, resources: Resource[]): void {
  const progress = loadProgress();
  const picks = getTodaysPicks(progress, date) ?? { date, domainIds: [], resources: {} };
  saveProgress({ ...progress, picks: { ...picks, resources: { ...picks.resources, [domainId]: resources } } });
}
