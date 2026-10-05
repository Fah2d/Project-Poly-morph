import "server-only";
import { z } from "zod";
import { extractArticle } from "./extract";
import { generateGrounded, parseJsonFromText } from "./gemini";
import type { Candidate } from "./sources";

const LinksSchema = z.array(z.object({ title: z.string(), url: z.url() })).max(5);

/**
 * Fallback when no API source has a usable article: asks Gemini with Google Search
 * grounding for real article URLs. URLs Gemini writes come first, then the pages it
 * cited (Google redirect links that `fetch` follows to the real page).
 */
export async function searchWithGrounding(subtopic: string, domainName: string): Promise<Candidate[]> {
  const { text, sources } = await generateGrounded(
    `Use Google Search to find 3 free, publicly readable, beginner-friendly articles about "${subtopic}" ` +
      `(topic area: ${domainName}). Prefer long-form explainers from reputable sites. ` +
      `Avoid paywalled sites, videos, PDFs, forums, and social media. ` +
      `Reply with only a JSON array like [{"title": "...", "url": "https://..."}] using the exact article URLs.`,
  );
  const stated = parseJsonFromText(text, LinksSchema) ?? [];
  const cited = sources.map((s) => ({ title: s.title, url: s.uri }));
  return [...stated, ...cited].map((link) => ({
    source: "web",
    title: link.title,
    url: link.url,
    load: () => extractArticle(link.url),
  }));
}
