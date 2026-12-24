import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { explainXp, friendXp, levelInfo, levelUpsFor, quizXp, totalXp, xpForLevel } from "./xp.ts";

describe("step XP", () => {
  test("quiz: 6 XP per correct answer, max 30 for 5 questions", () => {
    assert.equal(quizXp(0), 0);
    assert.equal(quizXp(3), 18);
    assert.equal(quizXp(5), 30);
  });

  test("quiz: ignores negative and fractional counts", () => {
    assert.equal(quizXp(-2), 0);
    assert.equal(quizXp(2.9), 12);
  });

  test("explain: score * 4, score rounded and clamped to 0-10", () => {
    assert.equal(explainXp(0), 0);
    assert.equal(explainXp(7), 28);
    assert.equal(explainXp(10), 40);
    assert.equal(explainXp(6.5), 28);
    assert.equal(explainXp(14), 40);
    assert.equal(explainXp(-3), 0);
  });

  test("friend: score * 2, score rounded and clamped to 0-10", () => {
    assert.equal(friendXp(0), 0);
    assert.equal(friendXp(8), 16);
    assert.equal(friendXp(10), 20);
    assert.equal(friendXp(11), 20);
    assert.equal(friendXp(-1), 0);
  });
});

describe("xpForLevel", () => {
  test("follows ceil(100 * N^1.5)", () => {
    assert.deepEqual([0, 1, 2, 3, 4, 5].map(xpForLevel), [0, 100, 283, 520, 800, 1119]);
  });

  test("level 0 and below need no XP", () => {
    assert.equal(xpForLevel(-1), 0);
  });
});

describe("levelInfo", () => {
  test("no XP is level 0 with no progress", () => {
    assert.deepEqual(levelInfo(0), { level: 0, totalXp: 0, xpIntoLevel: 0, xpForNext: 100, progress: 0 });
  });

  test("reaching a threshold exactly gives that level", () => {
    assert.equal(levelInfo(99).level, 0);
    assert.equal(levelInfo(100).level, 1);
    assert.equal(levelInfo(282).level, 1);
    assert.equal(levelInfo(283).level, 2);
  });

  test("progress is measured within the current level", () => {
    const info = levelInfo(400); // L2 = 283, L3 = 520
    assert.equal(info.level, 2);
    assert.equal(info.xpIntoLevel, 117);
    assert.equal(info.xpForNext, 237);
    assert.equal(info.progress, 117 / 237);
  });

  test("negative and fractional XP are floored at 0 and rounded down", () => {
    assert.equal(levelInfo(-50).totalXp, 0);
    assert.equal(levelInfo(-50).level, 0);
    assert.equal(levelInfo(99.9).level, 0);
  });

  test("progress stays within 0-1 across many totals", () => {
    for (let xp = 0; xp <= 5000; xp += 37) {
      const { progress } = levelInfo(xp);
      assert.ok(progress >= 0 && progress < 1, `progress ${progress} at ${xp} XP`);
    }
  });
});

describe("totalXp", () => {
  test("sums every domain", () => {
    assert.equal(totalXp({}), 0);
    assert.equal(totalXp({ physics: 120, film: 45 }), 165);
  });
});

describe("levelUpsFor", () => {
  test("no level-up when no threshold is crossed", () => {
    assert.deepEqual(levelUpsFor({ physics: 10 }, "physics", 50), []);
  });

  test("domain and overall level up together for a first domain", () => {
    assert.deepEqual(levelUpsFor({}, "physics", 100), [
      { domainId: "physics", level: 1 },
      { domainId: null, level: 1 },
    ]);
  });

  test("overall can level up while the domain does not", () => {
    // Overall goes 90 -> 110 (crosses L1); space goes 0 -> 20 (stays L0).
    assert.deepEqual(levelUpsFor({ physics: 90 }, "space", 20), [{ domainId: null, level: 1 }]);
  });

  test("reports the new level when several are skipped at once", () => {
    assert.deepEqual(levelUpsFor({ film: 0 }, "film", 600), [
      { domainId: "film", level: 3 },
      { domainId: null, level: 3 },
    ]);
  });

  test("does not change the input", () => {
    const domainXp = { physics: 90 };
    levelUpsFor(domainXp, "physics", 20);
    assert.deepEqual(domainXp, { physics: 90 });
  });
});
