import assert from "node:assert/strict";
import { beforeEach, describe, test } from "node:test";
import {
  completeSession,
  loadProgress,
  PROGRESS_VERSION,
  resetProgress,
  saveDomainPicks,
  saveResourcePicks,
  subscribeLevelUps,
} from "./storage.ts";

/** In-memory stand-in for window.localStorage; `blocked` makes writes throw like a full or private store. */
class MemoryStorage {
  items = new Map<string, string>();
  blocked = false;
  getItem(key: string) {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    if (this.blocked) throw new Error("QuotaExceededError");
    this.items.set(key, value);
  }
  removeItem(key: string) {
    this.items.delete(key);
  }
}

let storage = new MemoryStorage();
// storage.ts only touches `window` when called, so a fresh store per test is swapped in here.
Object.assign(globalThis, {
  window: {
    get localStorage() {
      return storage;
    },
  },
});

const KEY = "levelread:progress";

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: "s1",
    date: "2026-12-26T10:00:00.000Z",
    domainId: "physics",
    resourceId: "aaaaaaaaaaaa",
    resourceTitle: "Black holes",
    xp: { quiz: 24, explain: 32, friend: 16, bonus: 10 },
    totalXp: 82,
    completed: true,
    ...overrides,
  };
}

function store(data: unknown) {
  storage.items.set(KEY, typeof data === "string" ? data : JSON.stringify(data));
}

beforeEach(() => {
  storage = new MemoryStorage();
});

describe("loadProgress", () => {
  test("returns empty progress when nothing is saved", () => {
    assert.deepEqual(loadProgress(), { version: PROGRESS_VERSION, domainXp: {}, sessions: [], picks: null });
  });

  test("returns the same object until storage changes", () => {
    store({ version: 2, domainXp: { physics: 5 }, sessions: [], picks: null });
    assert.equal(loadProgress(), loadProgress());
  });

  test("migrates v1 data, which had no picks", () => {
    store({ version: 1, domainXp: { physics: 82 }, sessions: [session()] });
    const progress = loadProgress();
    assert.equal(progress.version, PROGRESS_VERSION);
    assert.equal(progress.picks, null);
    assert.deepEqual(progress.domainXp, { physics: 82 });
    assert.equal(progress.sessions.length, 1);
  });

  test("keeps XP and history when the cached picks are invalid", () => {
    const badPicks = { date: "2026-12-26", domainIds: ["physics"], resources: { physics: [{ id: 1, source: "arxiv" }] } };
    store({ version: 2, domainXp: { physics: 82 }, sessions: [session()], picks: badPicks });
    const progress = loadProgress();
    assert.deepEqual(progress.domainXp, { physics: 82 });
    assert.equal(progress.sessions.length, 1);
    assert.equal(progress.picks, null);
    assert.ok(storage.items.has(KEY), "the saved value is not moved aside");
  });

  test("drops only the invalid session and XP entries", () => {
    store({
      version: 2,
      domainXp: { physics: 82, history: -5, art: "ten" },
      sessions: [session(), session({ id: "s2", totalXp: "lots" })],
      picks: null,
    });
    const progress = loadProgress();
    assert.deepEqual(progress.domainXp, { physics: 82 });
    assert.deepEqual(
      progress.sessions.map((s) => s.id),
      ["s1"],
    );
  });

  test("moves unreadable data aside and starts fresh", () => {
    store("{not json");
    assert.deepEqual(loadProgress().domainXp, {});
    assert.equal(storage.items.has(KEY), false);
    const copies = [...storage.items.keys()].filter((k) => k.startsWith(`${KEY}:corrupt:`));
    assert.equal(copies.length, 1);
    assert.equal(storage.items.get(copies[0]), "{not json");
  });

  test("treats a wrong outer shape as corrupt", () => {
    store({ version: 2, domainXp: [], sessions: "none", picks: null });
    assert.deepEqual(loadProgress().sessions, []);
    assert.equal(storage.items.has(KEY), false);
  });
});

describe("completeSession", () => {
  test("adds XP to the domain and records the session", () => {
    const result = completeSession(session());
    assert.equal(result.saved, true);
    assert.deepEqual(loadProgress().domainXp, { physics: 82 });
    assert.equal(loadProgress().sessions.length, 1);
  });

  test("completes each resource only once", () => {
    completeSession(session());
    const again = completeSession(session({ id: "s2", totalXp: 50 }));
    assert.equal(again.session.id, "s1");
    assert.deepEqual(loadProgress().domainXp, { physics: 82 });
    assert.equal(loadProgress().sessions.length, 1);
  });

  test("announces level-ups", () => {
    const seen: unknown[] = [];
    const unsubscribe = subscribeLevelUps((ups) => seen.push(...ups));
    completeSession(session({ totalXp: 120 }));
    unsubscribe();
    assert.deepEqual(seen, [
      { domainId: "physics", level: 1 },
      { domainId: null, level: 1 },
    ]);
  });

  test("reports saved: false when storage refuses the write", () => {
    storage.blocked = true;
    const result = completeSession(session());
    assert.equal(result.saved, false);
    assert.deepEqual(loadProgress().domainXp, {});
  });
});

describe("resetProgress", () => {
  test("clears XP and history but keeps today's picks", () => {
    saveDomainPicks("2026-12-26", ["physics", "art", "history"]);
    completeSession(session());
    resetProgress();
    const progress = loadProgress();
    assert.deepEqual(progress.domainXp, {});
    assert.deepEqual(progress.sessions, []);
    assert.deepEqual(progress.picks?.domainIds, ["physics", "art", "history"]);
  });
});

describe("saveDomainPicks", () => {
  const resource = {
    id: "aaaaaaaaaaaa",
    domainId: "space",
    title: "Black holes",
    url: "https://en.wikipedia.org/wiki/Black_hole",
    source: "wikipedia" as const,
    summary: "What black holes are.",
    wordCount: 1200,
    readMinutes: 6,
  };

  test("keeps the first picks of the day", () => {
    saveDomainPicks("2026-12-27", ["physics", "art", "history"]);
    saveDomainPicks("2026-12-27", ["space", "film", "chemistry"]);
    assert.deepEqual(loadProgress().picks?.domainIds, ["physics", "art", "history"]);
  });

  test("replaces yesterday's picks", () => {
    saveDomainPicks("2026-12-26", ["physics", "art", "history"]);
    saveDomainPicks("2026-12-27", ["space", "film", "chemistry"]);
    assert.deepEqual(loadProgress().picks, { date: "2026-12-27", domainIds: ["space", "film", "chemistry"], resources: {} });
  });

  test("still saves domains after a domain page cached resources first", () => {
    saveResourcePicks("2026-12-27", "space", [resource]);
    assert.deepEqual(loadProgress().picks?.domainIds, []);
    saveDomainPicks("2026-12-27", ["physics", "art", "history"]);
    const picks = loadProgress().picks;
    assert.deepEqual(picks?.domainIds, ["physics", "art", "history"]);
    assert.deepEqual(picks?.resources, { space: [resource] });
  });
});
