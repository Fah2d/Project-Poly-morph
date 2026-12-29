import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { fetchPublic, isPublicHttpUrl, MAX_REDIRECTS } from "./publicUrl.ts";

/** Fake fetch serving `routes` (url → response factory) and recording every URL requested. */
function fakeFetch(routes: Record<string, () => Response>) {
  const requested: string[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    requested.push(url);
    assert.equal(init?.redirect, "manual", "redirects must not be followed automatically");
    const route = routes[url];
    return route ? route() : new Response("not found", { status: 404 });
  }) as typeof fetch;
  return { impl, requested };
}

const redirect = (location: string, status = 302) => () => new Response(null, { status, headers: { location } });
const page = () => new Response("<html>ok</html>", { status: 200, headers: { "content-type": "text/html" } });

describe("isPublicHttpUrl", () => {
  test("accepts public http(s) URLs", () => {
    assert.ok(isPublicHttpUrl("https://en.wikipedia.org/wiki/Entropy"));
    assert.ok(isPublicHttpUrl("http://example.com/a?b=c"));
    assert.ok(isPublicHttpUrl("https://100.200.1.1/"));
  });

  test("rejects other schemes, local names and private ranges", () => {
    for (const url of [
      "not a url",
      "ftp://example.com/file",
      "file:///etc/passwd",
      "http://localhost:3000/",
      "http://app.localhost/",
      "http://printer.local/",
      "http://metadata.google.internal/",
      "http://[::1]/",
      "http://127.0.0.1/",
      "http://2130706433/", // 127.0.0.1 written as a number
      "http://0.0.0.0/",
      "http://10.1.2.3/",
      "http://172.16.0.1/",
      "http://172.31.255.255/",
      "http://192.168.1.1/",
      "http://169.254.169.254/latest/meta-data/",
      "http://100.64.0.1/",
      "http://100.127.255.255/",
    ]) {
      assert.equal(isPublicHttpUrl(url), false, url);
    }
  });
});

describe("fetchPublic", () => {
  test("returns a direct response with its URL", async () => {
    const { impl, requested } = fakeFetch({ "https://example.com/a": page });
    const result = await fetchPublic("https://example.com/a", {}, impl);
    assert.equal(result?.res.status, 200);
    assert.equal(result?.url, "https://example.com/a");
    assert.deepEqual(requested, ["https://example.com/a"]);
  });

  test("follows public redirects, resolving relative locations", async () => {
    const { impl, requested } = fakeFetch({
      "https://short.example/x": redirect("https://example.com/start", 301),
      "https://example.com/start": redirect("/final?id=1", 307),
      "https://example.com/final?id=1": page,
    });
    const result = await fetchPublic("https://short.example/x", {}, impl);
    assert.equal(result?.res.status, 200);
    assert.equal(result?.url, "https://example.com/final?id=1");
    assert.equal(requested.length, 3);
  });

  test("never requests a private address reached by redirect", async () => {
    const { impl, requested } = fakeFetch({
      "https://example.com/a": redirect("http://169.254.169.254/latest/meta-data/"),
    });
    assert.equal(await fetchPublic("https://example.com/a", {}, impl), null);
    assert.deepEqual(requested, ["https://example.com/a"]);
  });

  test("never requests a private starting URL", async () => {
    const { impl, requested } = fakeFetch({});
    assert.equal(await fetchPublic("http://localhost:3000/api/health", {}, impl), null);
    assert.deepEqual(requested, []);
  });

  test(`gives up after ${MAX_REDIRECTS} redirects`, async () => {
    const { impl, requested } = fakeFetch({ "https://example.com/loop": redirect("https://example.com/loop") });
    assert.equal(await fetchPublic("https://example.com/loop", {}, impl), null);
    assert.equal(requested.length, MAX_REDIRECTS + 1);
  });

  test("returns a 3xx without a Location header as-is", async () => {
    const { impl } = fakeFetch({ "https://example.com/a": () => new Response(null, { status: 304 }) });
    const result = await fetchPublic("https://example.com/a", {}, impl);
    assert.equal(result?.res.status, 304);
  });

  test("passes request options through", async () => {
    let seen: RequestInit | undefined;
    const impl = (async (_url: string | URL | Request, init?: RequestInit) => {
      seen = init;
      return page();
    }) as typeof fetch;
    await fetchPublic("https://example.com/a", { headers: { "User-Agent": "LevelRead-test" } }, impl);
    assert.deepEqual(seen?.headers, { "User-Agent": "LevelRead-test" });
    assert.equal(seen?.redirect, "manual");
  });
});
