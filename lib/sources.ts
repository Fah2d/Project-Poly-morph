import "server-only";
import { extractArticle, toArticle, USER_AGENT, type Article } from "./extract";
import type { SourceId } from "./types";

type ApiSource = Exclude<SourceId, "web">;

export interface SearchQuery {
  /** Free-text search, e.g. "confirmation bias". */
  query: string;
  /** Single lowercase tag for dev.to, e.g. "encryption". */
  tag: string;
}

export interface Candidate {
  source: SourceId;
  title: string;
  url: string;
  /** Fetches the full text; null when unreadable, paywalled, or too short. */
  load: () => Promise<Article | null>;
}

const API_TIMEOUT_MS = 8_000;
const RESULTS_PER_SOURCE = 3;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (!res.ok) {
      await res.body?.cancel();
      return null;
    }
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

// --- Wikipedia (MediaWiki search + plain-text extracts) ---

const WIKI_API = "https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*";

/** Drops reference-style sections and "== Heading ==" markers from a plain-text extract. */
function cleanWikiText(text: string): string {
  const cut = text.search(/\n==+ ?(See also|References|Notes|Further reading|External links|Bibliography|Sources) ?==+/);
  return (cut >= 0 ? text.slice(0, cut) : text).replace(/^==+ ?(.*?) ?==+$/gm, "$1");
}

async function loadWikipedia(pageId: number, url: string): Promise<Article | null> {
  const data = await getJson<{ query?: { pages?: { title: string; extract?: string }[] } }>(
    `${WIKI_API}&action=query&prop=extracts&explaintext=1&pageids=${pageId}`,
  );
  const page = data?.query?.pages?.[0];
  return page?.extract ? toArticle(url, page.title, cleanWikiText(page.extract)) : null;
}

async function searchWikipedia({ query }: SearchQuery): Promise<Candidate[]> {
  const data = await getJson<{ query?: { search?: { title: string; pageid: number }[] } }>(
    `${WIKI_API}&action=query&list=search&srlimit=${RESULTS_PER_SOURCE}&srsearch=${encodeURIComponent(query)}`,
  );
  return (data?.query?.search ?? []).map((hit): Candidate => {
    const url = `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`;
    return { source: "wikipedia", title: hit.title, url, load: () => loadWikipedia(hit.pageid, url) };
  });
}

// --- dev.to (public API has no full-text search, so search by tag) ---

function markdownToText(md: string): string {
  return md
    .replace(/{%.*?%}/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^```.*$/gm, "")
    .replace(/[*_`>]/g, "");
}

async function loadDevto(id: number, url: string): Promise<Article | null> {
  const data = await getJson<{ title: string; body_markdown?: string }>(`https://dev.to/api/articles/${id}`);
  return data?.body_markdown ? toArticle(url, data.title, markdownToText(data.body_markdown)) : null;
}

async function searchDevto({ tag }: SearchQuery): Promise<Candidate[]> {
  const data = await getJson<{ id: number; title: string; url: string }[]>(
    `https://dev.to/api/articles?tag=${encodeURIComponent(tag)}&top=365&per_page=${RESULTS_PER_SOURCE}`,
  );
  return (data ?? []).map((a): Candidate => ({ source: "devto", title: a.title, url: a.url, load: () => loadDevto(a.id, a.url) }));
}

// --- Hacker News (Algolia search; stories link to external articles) ---

async function searchHackerNews({ query }: SearchQuery): Promise<Candidate[]> {
  const data = await getJson<{ hits?: { title?: string; url?: string | null }[] }>(
    `https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=${RESULTS_PER_SOURCE * 2}&query=${encodeURIComponent(query)}`,
  );
  return (data?.hits ?? [])
    .flatMap((h) => (h.url && h.title ? [{ title: h.title, url: h.url }] : []))
    .slice(0, RESULTS_PER_SOURCE)
    .map((h): Candidate => ({ source: "hackernews", ...h, load: () => extractArticle(h.url) }));
}

// --- Reddit (public JSON; often blocked for servers, so failures yield no results) ---

interface RedditPost {
  title: string;
  permalink: string;
  url: string;
  is_self: boolean;
  selftext: string;
  over_18: boolean;
}

async function searchReddit({ query }: SearchQuery): Promise<Candidate[]> {
  const data = await getJson<{ data?: { children?: { data: RedditPost }[] } }>(
    `https://www.reddit.com/search.json?sort=relevance&t=all&limit=${RESULTS_PER_SOURCE * 2}&q=${encodeURIComponent(query)}`,
  );
  return (data?.data?.children ?? [])
    .map((c) => c.data)
    .filter((p) => !p.over_18)
    .slice(0, RESULTS_PER_SOURCE)
    .map((p): Candidate => {
      const permalink = `https://www.reddit.com${p.permalink}`;
      return p.is_self
        ? { source: "reddit", title: p.title, url: permalink, load: async () => toArticle(permalink, p.title, p.selftext) }
        : { source: "reddit", title: p.title, url: p.url, load: () => extractArticle(p.url) };
    });
}

const SEARCHERS: Record<ApiSource, (q: SearchQuery) => Promise<Candidate[]>> = {
  wikipedia: searchWikipedia,
  devto: searchDevto,
  hackernews: searchHackerNews,
  reddit: searchReddit,
};

/** Queries the given sources in parallel; candidates come back in source order. */
export async function searchSources(sources: ApiSource[], q: SearchQuery): Promise<Candidate[]> {
  const lists = await Promise.all(sources.map((s) => SEARCHERS[s](q).catch(() => [])));
  return lists.flat();
}
