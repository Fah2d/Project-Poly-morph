import type { Domain } from "./types";

export const DOMAINS: Domain[] = [
  { id: "psychology", name: "Psychology Theories", emoji: "🧠", color: "#be185d", searchKeywords: ["cognitive bias", "psychology theory", "behavioral psychology", "memory", "motivation"], preferredSources: ["wikipedia", "reddit", "hackernews"] },
  { id: "philosophy", name: "Philosophy", emoji: "🤔", color: "#6d28d9", searchKeywords: ["philosophy", "ethics", "thought experiment", "stoicism", "epistemology"], preferredSources: ["wikipedia", "reddit"] },
  { id: "space", name: "Space & Cosmos", emoji: "🚀", color: "#1e3a8a", searchKeywords: ["astronomy", "black hole", "exoplanet", "space exploration", "cosmology"], preferredSources: ["wikipedia", "hackernews", "reddit"] },
  { id: "ancient-history", name: "Ancient History", emoji: "🏛️", color: "#92400e", searchKeywords: ["ancient civilization", "Roman Empire", "ancient Egypt", "Mesopotamia", "archaeology"], preferredSources: ["wikipedia", "reddit"] },
  { id: "mythology", name: "Mythology", emoji: "🐉", color: "#9a3412", searchKeywords: ["mythology", "Greek myth", "Norse myth", "folklore", "legendary creature"], preferredSources: ["wikipedia", "reddit"] },
  { id: "economics", name: "Economics", emoji: "📈", color: "#047857", searchKeywords: ["economics", "inflation", "game theory", "market", "behavioral economics"], preferredSources: ["wikipedia", "hackernews", "reddit"] },
  { id: "cybersecurity", name: "Cybersecurity", emoji: "🔐", color: "#0f766e", searchKeywords: ["cybersecurity", "encryption", "phishing", "malware", "zero-day"], preferredSources: ["devto", "hackernews", "wikipedia"] },
  { id: "ai-ml", name: "AI & Machine Learning", emoji: "🤖", color: "#4338ca", searchKeywords: ["machine learning", "neural network", "large language model", "reinforcement learning", "computer vision"], preferredSources: ["devto", "hackernews", "wikipedia"] },
  { id: "programming", name: "Programming", emoji: "💻", color: "#1d4ed8", searchKeywords: ["programming", "algorithm", "software design", "data structure", "debugging"], preferredSources: ["devto", "hackernews", "wikipedia"] },
  { id: "human-body", name: "Human Body", emoji: "🫀", color: "#b91c1c", searchKeywords: ["human anatomy", "physiology", "immune system", "sleep", "nervous system"], preferredSources: ["wikipedia", "reddit"] },
  { id: "animals-nature", name: "Animals & Nature", emoji: "🦊", color: "#15803d", searchKeywords: ["animal behavior", "ecosystem", "evolution", "wildlife", "plants"], preferredSources: ["wikipedia", "reddit"] },
  { id: "food-science", name: "Food Science", emoji: "🍳", color: "#c2410c", searchKeywords: ["food science", "fermentation", "Maillard reaction", "cooking chemistry", "nutrition"], preferredSources: ["wikipedia", "reddit", "hackernews"] },
  { id: "music-theory", name: "Music Theory", emoji: "🎵", color: "#a21caf", searchKeywords: ["music theory", "harmony", "chord progression", "rhythm", "musical scale"], preferredSources: ["wikipedia", "reddit"] },
  { id: "film", name: "Film & Cinema", emoji: "🎬", color: "#3f3f46", searchKeywords: ["filmmaking", "cinematography", "film history", "film editing", "film genre"], preferredSources: ["wikipedia", "reddit"] },
  { id: "game-design", name: "Game Design", emoji: "🎮", color: "#7c3aed", searchKeywords: ["game design", "game mechanics", "level design", "gamification", "video game history"], preferredSources: ["devto", "hackernews", "wikipedia", "reddit"] },
  { id: "architecture", name: "Architecture", emoji: "🏗️", color: "#57534e", searchKeywords: ["architecture", "architectural style", "urban planning", "famous building", "structural engineering"], preferredSources: ["wikipedia", "reddit"] },
  { id: "linguistics", name: "Linguistics", emoji: "🗣️", color: "#0e7490", searchKeywords: ["linguistics", "language evolution", "phonetics", "etymology", "grammar"], preferredSources: ["wikipedia", "reddit"] },
  { id: "math-puzzles", name: "Math Puzzles", emoji: "🧩", color: "#0369a1", searchKeywords: ["math puzzle", "paradox", "probability", "number theory", "recreational mathematics"], preferredSources: ["wikipedia", "hackernews", "reddit"] },
  { id: "physics", name: "Physics", emoji: "⚛️", color: "#2563eb", searchKeywords: ["physics", "quantum mechanics", "relativity", "thermodynamics", "particle physics"], preferredSources: ["wikipedia", "hackernews", "reddit"] },
  { id: "chemistry", name: "Chemistry", emoji: "🧪", color: "#0b766c", searchKeywords: ["chemistry", "chemical reaction", "periodic table", "molecule", "organic chemistry"], preferredSources: ["wikipedia", "reddit"] },
  { id: "inventions", name: "Famous Inventions", emoji: "💡", color: "#a16207", searchKeywords: ["invention", "history of technology", "inventor", "patent", "innovation"], preferredSources: ["wikipedia", "hackernews", "reddit"] },
  { id: "geopolitics", name: "Geopolitics", emoji: "🌍", color: "#1e40af", searchKeywords: ["geopolitics", "international relations", "trade route", "border dispute", "alliance"], preferredSources: ["wikipedia", "reddit", "hackernews"] },
  { id: "money-investing", name: "Money & Investing", emoji: "💰", color: "#166534", searchKeywords: ["personal finance", "investing", "compound interest", "index fund", "stock market"], preferredSources: ["wikipedia", "reddit", "hackernews"] },
  { id: "sports-science", name: "Sports Science", emoji: "🏃", color: "#dc2626", searchKeywords: ["sports science", "exercise physiology", "biomechanics", "strength training", "endurance"], preferredSources: ["wikipedia", "reddit"] },
  { id: "art-history", name: "Art History", emoji: "🎨", color: "#9d174d", searchKeywords: ["art history", "art movement", "Renaissance", "Impressionism", "famous painting"], preferredSources: ["wikipedia", "reddit"] },
  { id: "unsolved-mysteries", name: "Unsolved Mysteries", emoji: "🕵️", color: "#374151", searchKeywords: ["unsolved mystery", "undeciphered", "unexplained phenomenon", "lost civilization", "cold case"], preferredSources: ["wikipedia", "reddit"] },
  { id: "habits-productivity", name: "Habits & Productivity", emoji: "⏱️", color: "#b45309", searchKeywords: ["habit formation", "productivity", "time management", "focus", "procrastination"], preferredSources: ["devto", "hackernews", "wikipedia", "reddit"] },
];

export function getDomain(id: string): Domain | undefined {
  return DOMAINS.find((d) => d.id === id);
}

/** Deterministic 32-bit hash of a string (FNV-1a). */
function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Small seeded PRNG (mulberry32). */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Local calendar date as YYYY-MM-DD. */
export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Same 3 domains all day; a different set tomorrow. */
export function getDailyDomains(dateKey: string, count = 3): Domain[] {
  const rand = mulberry32(hashString(dateKey));
  const pool = [...DOMAINS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
