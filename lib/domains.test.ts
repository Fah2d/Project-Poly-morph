import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { DOMAINS, getDailyDomains, getDomain, todayKey } from "./domains.ts";

describe("DOMAINS", () => {
  test("ids are unique", () => {
    assert.equal(new Set(DOMAINS.map((d) => d.id)).size, DOMAINS.length);
  });

  test("getDomain finds by id and returns undefined for unknown ids", () => {
    assert.equal(getDomain("physics")?.name, "Physics");
    assert.equal(getDomain("not-a-domain"), undefined);
  });
});

describe("todayKey", () => {
  test("formats the local date as YYYY-MM-DD with zero padding", () => {
    assert.equal(todayKey(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
    assert.equal(todayKey(new Date(2026, 11, 24, 0, 0)), "2026-12-24");
  });
});

describe("getDailyDomains", () => {
  test("returns 3 distinct, known domains", () => {
    const picks = getDailyDomains("2026-12-24");
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks.map((d) => d.id)).size, 3);
    for (const d of picks) assert.equal(getDomain(d.id), d);
  });

  test("is the same all day", () => {
    assert.deepEqual(
      getDailyDomains("2026-12-24").map((d) => d.id),
      getDailyDomains("2026-12-24").map((d) => d.id),
    );
  });

  test("changes from day to day", () => {
    const days = ["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24"];
    const sets = new Set(days.map((day) => getDailyDomains(day).map((d) => d.id).join(",")));
    assert.ok(sets.size > 1, "every day picked the same domains");
  });

  test("honors a custom count and does not reorder DOMAINS", () => {
    const before = DOMAINS.map((d) => d.id);
    assert.equal(getDailyDomains("2026-12-24", 5).length, 5);
    assert.deepEqual(DOMAINS.map((d) => d.id), before);
  });
});
