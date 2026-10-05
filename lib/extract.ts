import "server-only";
import { Readability } from "@mozilla/readability";
import { JSDOM, VirtualConsole } from "jsdom";

export const MIN_WORDS = 300;
/**
 * Wikimedia limits clients without contact info in the User-Agent to 10 requests/min
 * (200/min with it), so set LEVELREAD_CONTACT to an email or URL in .env.local.
 */
export const USER_AGENT = `LevelRead/0.1 (educational reader${process.env.LEVELREAD_CONTACT ? `; ${process.env.LEVELREAD_CONTACT}` : ""})`;
const FETCH_TIMEOUT_MS = 12_000;
const MAX_HTML_CHARS = 3_000_000;

export interface Article {
  url: string;
  title: string;
  text: string;
  wordCount: number;
}

const PAYWALL_PATTERNS = [
  /subscribe (now )?to (continue|keep) reading/i,
  /(this|the) (article|story) is (only )?(available )?(for|to) (paying |paid )?subscribers/i,
  /create a free account to (continue|keep) reading/i,
  /sign in to (continue|keep) reading/i,
  /you('ve| have) (reached|read) your (free )?(article )?limit/i,
];

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Collapses runs of spaces and blank lines while keeping paragraph breaks. */
export function cleanText(text: string): string {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Builds an Article, or null when the text is too short to be worth reading. */
export function toArticle(url: string, title: string, rawText: string): Article | null {
  const text = cleanText(rawText);
  const wordCount = countWords(text);
  return wordCount >= MIN_WORDS ? { url, title: title.trim(), text, wordCount } : null;
}

/** Only public http(s) URLs; blocks localhost and private IP ranges. */
export function isPublicHttpUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  return !(
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.startsWith("[") ||
    /^(127|10|0)\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

/** Must run before Readability, which strips <script> tags from the document. */
function hasPaywallMarkup(doc: Document): boolean {
  const ldJson = [...doc.querySelectorAll('script[type="application/ld+json"]')];
  return ldJson.some((s) => /"isAccessibleForFree"\s*:\s*"?false/i.test(s.textContent ?? ""));
}

/**
 * Fetches a web page and extracts its main text with Readability.
 * Returns null when the page fails to load, is paywalled, or is under MIN_WORDS.
 */
export async function extractArticle(url: string): Promise<Article | null> {
  if (!isPublicHttpUrl(url)) return null;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch {
    return null;
  }
  const finalUrl = res.url || url;
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html") || !isPublicHttpUrl(finalUrl)) {
    await res.body?.cancel();
    return null;
  }

  let html: string;
  try {
    html = await res.text();
  } catch {
    return null;
  }
  if (html.length > MAX_HTML_CHARS) return null;

  const dom = new JSDOM(html, { url: finalUrl, virtualConsole: new VirtualConsole() });
  try {
    const doc = dom.window.document;
    if (hasPaywallMarkup(doc)) return null;
    const parsed = new Readability(doc).parse();
    const text = parsed?.textContent ?? "";
    if (!parsed || PAYWALL_PATTERNS.some((p) => p.test(text))) return null;
    return toArticle(finalUrl, parsed.title || doc.title, text);
  } catch {
    return null;
  } finally {
    dom.window.close();
  }
}
