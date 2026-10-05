// Shared types for LevelRead.

export type SourceId = "wikipedia" | "devto" | "hackernews" | "reddit" | "web";

export interface Domain {
  id: string;
  name: string;
  emoji: string;
  /** Hex color; dark enough for white text on top. */
  color: string;
  searchKeywords: string[];
  /** API sources to try, in order. */
  preferredSources: Exclude<SourceId, "web">[];
}

/** A readable article as sent to the client (full text stays server-side). */
export interface Resource {
  id: string;
  domainId: string;
  title: string;
  url: string;
  source: SourceId;
  summary: string;
  wordCount: number;
  readMinutes: number;
}

export interface Question {
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  /** Short verbatim quote from the article that supports the answer. */
  evidence: string;
}

export interface Quiz {
  resourceId: string;
  questions: Question[];
}

/** Result of a Gemini grading call (explain or tell-a-friend step). */
export interface Grade {
  score: number; // 0-10
  feedback: string;
}

export interface SessionXp {
  quiz: number; // max 30
  explain: number; // max 40
  friend: number; // max 20
  bonus: number; // 10 when all steps are done
}

export interface Session {
  id: string;
  date: string; // ISO timestamp
  domainId: string;
  resourceId: string;
  resourceTitle: string;
  xp: SessionXp;
  totalXp: number;
  completed: boolean;
}

/** Today's picks, cached so the home page and domain pages render instantly. */
export interface DailyPicks {
  date: string; // YYYY-MM-DD, local
  domainIds: string[];
  /** Resources fetched today, per domain id. */
  resources: Record<string, Resource[]>;
}

export interface Progress {
  version: number;
  /** Total XP per domain id. */
  domainXp: Record<string, number>;
  sessions: Session[];
  picks: DailyPicks | null;
}
