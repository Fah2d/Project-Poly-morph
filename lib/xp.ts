// XP rules per session step. Levels and per-domain totals arrive in Phase 7.

export const QUIZ_XP_PER_CORRECT = 6;

/** Up to 30 XP: 6 per correct answer. */
export function quizXp(correct: number): number {
  return Math.max(0, Math.floor(correct)) * QUIZ_XP_PER_CORRECT;
}

export const EXPLAIN_XP_PER_POINT = 4;

/** Up to 40 XP: grade score (0-10) * 4. */
export function explainXp(score: number): number {
  return Math.min(10, Math.max(0, Math.round(score))) * EXPLAIN_XP_PER_POINT;
}

export const FRIEND_XP_PER_POINT = 2;
export const COMPLETION_BONUS_XP = 10;

/** Up to 20 XP: grade score (0-10) * 2. */
export function friendXp(score: number): number {
  return Math.min(10, Math.max(0, Math.round(score))) * FRIEND_XP_PER_POINT;
}

// --- Levels ---
// Level N requires 100 * N^1.5 total XP (rounded up): L1 = 100, L2 = 283, L3 = 520, L4 = 800, L5 = 1119.
// Level 0 means no XP yet. Overall level uses the same curve on the sum of all domain XP.

export function xpForLevel(level: number): number {
  return level <= 0 ? 0 : Math.ceil(100 * level ** 1.5);
}

export interface LevelInfo {
  level: number;
  totalXp: number;
  /** XP earned since reaching `level`. */
  xpIntoLevel: number;
  /** XP between `level` and `level + 1`. */
  xpForNext: number;
  /** 0-1 progress toward the next level. */
  progress: number;
}

export function levelInfo(totalXp: number): LevelInfo {
  const xp = Math.max(0, Math.floor(totalXp));
  let level = 0;
  while (xpForLevel(level + 1) <= xp) level++;
  const floor = xpForLevel(level);
  const xpForNext = xpForLevel(level + 1) - floor;
  return { level, totalXp: xp, xpIntoLevel: xp - floor, xpForNext, progress: (xp - floor) / xpForNext };
}

export function totalXp(domainXp: Record<string, number>): number {
  return Object.values(domainXp).reduce((sum, xp) => sum + xp, 0);
}

export interface LevelUp {
  /** Domain id, or null for the overall level. */
  domainId: string | null;
  level: number;
}

/** Level-ups caused by adding `gained` XP to `domainId`. */
export function levelUpsFor(domainXp: Record<string, number>, domainId: string, gained: number): LevelUp[] {
  const before = domainXp[domainId] ?? 0;
  const ups: LevelUp[] = [];
  const domainLevel = levelInfo(before + gained).level;
  if (domainLevel > levelInfo(before).level) ups.push({ domainId, level: domainLevel });
  const overall = totalXp(domainXp);
  const overallLevel = levelInfo(overall + gained).level;
  if (overallLevel > levelInfo(overall).level) ups.push({ domainId: null, level: overallLevel });
  return ups;
}
