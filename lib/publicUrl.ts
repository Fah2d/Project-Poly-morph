// Server-side guard for fetching user-supplied or search-result URLs.
// No "server-only" import so the unit tests can load it; only lib/extract.ts uses it.

/** Redirects followed before a page is given up on, like a browser's limit but lower. */
export const MAX_REDIRECTS = 5;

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
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.startsWith("[") ||
    /^(127|10|0)\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)
  );
}

/**
 * fetch() that checks every redirect hop with isPublicHttpUrl before requesting it.
 * With `redirect: "follow"`, a public page that redirects to a private address
 * (e.g. 169.254.169.254) would be requested before the final URL could be checked.
 * Returns the response with the URL it came from, or null when the URL or any hop
 * is not public or there are too many redirects. `fetchImpl` is for tests.
 */
export async function fetchPublic(
  url: string,
  init: Omit<RequestInit, "redirect"> = {},
  fetchImpl: typeof fetch = fetch,
): Promise<{ res: Response; url: string } | null> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isPublicHttpUrl(current)) return null;
    const res = await fetchImpl(current, { ...init, redirect: "manual" });
    const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!location) return { res, url: current };
    await res.body?.cancel();
    try {
      current = new URL(location, current).toString();
    } catch {
      return null;
    }
  }
  return null;
}
