// Rough title matching between a subtopic and search-API candidates.
// No "server-only" import so the unit tests can load it; only lib/resources.ts uses it.

const STOPWORDS = new Set(["about", "from", "into", "that", "their", "there", "these", "this", "what", "when", "where", "which", "with", "your"]);

/**
 * Distinct lowercase words of 4+ letters, minus stopwords. Accents are dropped
 * ("Schrödinger" → "schrodinger") so they match unaccented spellings.
 */
export function titleWords(text: string): string[] {
  const words = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/);
  return [...new Set(words.filter((w) => w.length >= 4 && !STOPWORDS.has(w)))];
}

/**
 * The word plus its possible singulars. No single suffix rule gets both
 * "bias/biases" and "theory/theories" right, so two words match if any forms agree.
 */
function forms(word: string): string[] {
  const out = [word];
  if (word.endsWith("ies")) out.push(`${word.slice(0, -3)}y`);
  if (word.endsWith("es")) out.push(word.slice(0, -2));
  if (word.endsWith("s")) out.push(word.slice(0, -1));
  return out;
}

/** How many of the target's words appear in `title`, counting plural and singular as the same word. */
export function relevanceScore(title: string, target: string): number {
  const titleForms = new Set(titleWords(title).flatMap(forms));
  return titleWords(target).filter((w) => forms(w).some((f) => titleForms.has(f))).length;
}

/**
 * Keeps candidates whose title shares a word with `target`, best match first.
 * Ties keep their input order (the domain's preferredSources order). Search APIs often return off-topic hits.
 */
export function rankByRelevance<T extends { title: string }>(candidates: T[], target: string): T[] {
  return candidates
    .map((c) => ({ c, score: relevanceScore(c.title, target) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}
