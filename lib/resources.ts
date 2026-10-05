import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { todayKey } from "./domains";
import type { Article } from "./extract";
import { generateJson } from "./gemini";
import { searchWithGrounding } from "./grounding";
import { cachedDaily, saveResource } from "./resourceStore";
import { searchSources, type Candidate } from "./sources";
import type { Domain, Resource, SourceId } from "./types";

const RESOURCE_COUNT = 3;
/** Spare subtopics in case a primary one yields no relevant, readable article. */
const SUBTOPIC_COUNT = RESOURCE_COUNT + 2;
const WORDS_PER_MINUTE = 200;
const SUMMARY_INPUT_WORDS = 1200;

export class ResourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResourceError";
  }
}

const SubtopicsSchema = z.object({
  subtopics: z
    .array(
      z.object({
        title: z.string().min(2).max(80),
        query: z.string().min(2).max(80),
        tag: z.string().regex(/^[a-z0-9]{2,30}$/),
      }),
    )
    .length(SUBTOPIC_COUNT),
});
type Subtopic = z.infer<typeof SubtopicsSchema>["subtopics"][number];

const SummariesSchema = z.object({
  summaries: z.array(z.string().min(20).max(320)).length(RESOURCE_COUNT),
});

function pickSubtopics(domain: Domain): Promise<Subtopic[]> {
  return generateJson({
    schema: SubtopicsSchema,
    temperature: 1,
    prompt:
      `Suggest ${SUBTOPIC_COUNT} distinct, interesting, beginner-friendly subtopics within "${domain.name}". ` +
      `Use these keywords for guidance: ${domain.searchKeywords.join(", ")}. ` +
      `Each subtopic must be specific enough to have its own encyclopedia article (e.g. "Dunning-Kruger effect", not "biases"). ` +
      `For each give: title; query (2-5 word search query that finds an article about it); ` +
      `tag (one lowercase alphanumeric word, like a dev.to tag, e.g. "encryption").`,
  }).then((r) => r.subtopics);
}

/** Lowercases the host and drops hash, tracking params, and trailing slash so duplicates compare equal. */
export function normalizeUrl(raw: string): string {
  try {
    const url = new URL(raw);
    url.hash = "";
    url.hostname = url.hostname.toLowerCase().replace(/^(www|m)\./, "");
    for (const key of [...url.searchParams.keys()]) {
      if (/^(utm_|ref$|source$)/.test(key)) url.searchParams.delete(key);
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return raw;
  }
}

const STOPWORDS = new Set(["about", "from", "into", "that", "their", "there", "these", "this", "what", "when", "where", "which", "with", "your"]);

/** Lowercase word stems (4+ letters) for rough title matching. */
function stems(text: string): Set<string> {
  const words = text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/);
  return new Set(words.filter((w) => w.length >= 4 && !STOPWORDS.has(w)).map((w) => w.replace(/(ies|es|s)$/, "")));
}

/**
 * Keeps API candidates whose title shares a word with the subtopic, best match first
 * (ties keep the domain's preferredSources order). Search APIs often return off-topic hits.
 */
function rankByRelevance(candidates: Candidate[], sub: Subtopic): Candidate[] {
  const target = stems(`${sub.title} ${sub.query}`);
  return candidates
    .map((c) => ({ c, score: [...stems(c.title)].filter((w) => target.has(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}

/** Loads candidates in order until one is readable and its URL is not taken by another subtopic. */
async function firstReadable(candidates: Candidate[], claimed: Set<string>) {
  for (const c of candidates) {
    const key = normalizeUrl(c.url);
    if (claimed.has(key)) continue;
    claimed.add(key); // claim before awaiting so parallel subtopics skip it
    const article = await c.load().catch(() => null);
    const finalKey = article && normalizeUrl(article.url);
    if (article && finalKey && (finalKey === key || !claimed.has(finalKey))) {
      claimed.add(finalKey);
      return { source: c.source, article };
    }
    claimed.delete(key);
  }
  return null;
}

/** One Gemini call for all summaries (fewer calls = less free-tier quota and fewer 503s). */
async function summarize(articles: Article[]): Promise<string[]> {
  const blocks = articles.map(
    (a, i) => `### Article ${i + 1}: ${a.title}\n${a.text.split(/\s+/).slice(0, SUMMARY_INPUT_WORDS).join(" ")}`,
  );
  const { summaries } = await generateJson({
    schema: SummariesSchema,
    prompt:
      `For each of the ${articles.length} articles below, write a 1-2 sentence, plain-language summary ` +
      `(max 300 characters) that makes a curious beginner want to read it. Do not start with "This article". ` +
      `Return the summaries in the same order.\n\n${blocks.join("\n\n")}`,
  });
  return summaries;
}

type Found = { source: SourceId; article: Article };

async function resolveSubtopic(domain: Domain, sub: Subtopic, claimed: Set<string>): Promise<Found | null> {
  const fromApis = rankByRelevance(await searchSources(domain.preferredSources, sub), sub);
  const found = await firstReadable(fromApis, claimed);
  if (found) return found;
  const fromWeb = await searchWithGrounding(sub.title, domain.name).catch(() => []);
  return firstReadable(fromWeb, claimed);
}

function toResource(domain: Domain, { source, article }: Found, summary: string): Resource {
  const url = normalizeUrl(article.url);
  const id = createHash("sha1").update(url).digest("hex").slice(0, 12);
  const resource: Resource = {
    id,
    domainId: domain.id,
    title: article.title,
    url: article.url,
    source,
    summary,
    wordCount: article.wordCount,
    readMinutes: Math.ceil(article.wordCount / WORDS_PER_MINUTE),
  };
  saveResource({ resource, text: article.text }, url);
  return resource;
}

async function buildResources(domain: Domain): Promise<Resource[]> {
  const subtopics = await pickSubtopics(domain);
  const claimed = new Set<string>();
  const primary = subtopics.slice(0, RESOURCE_COUNT);
  const found = (await Promise.all(primary.map((s) => resolveSubtopic(domain, s, claimed)))).filter(
    (f): f is Found => f !== null,
  );
  for (const spare of subtopics.slice(RESOURCE_COUNT)) {
    if (found.length >= RESOURCE_COUNT) break;
    const f = await resolveSubtopic(domain, spare, claimed);
    if (f) found.push(f);
  }
  if (found.length < RESOURCE_COUNT) {
    throw new ResourceError(`Could only find ${found.length} readable articles for ${domain.name}. Try again.`);
  }
  const summaries = await summarize(found.map((f) => f.article));
  return found.map((f, i) => toResource(domain, f, summaries[i]));
}

/** Three readable resources from three subtopics; cached per domain per day. */
export function getDailyResources(domain: Domain): Promise<Resource[]> {
  return cachedDaily(`${domain.id}:${todayKey()}`, () => buildResources(domain));
}
