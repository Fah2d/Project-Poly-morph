import "server-only";
import type { Quiz, Resource } from "./types";

export interface StoredResource {
  resource: Resource;
  /** Full cleaned article text; never sent to the client. */
  text: string;
}

interface Store {
  resources: Map<string, StoredResource>;
  /** Resource id by normalized URL. */
  idsByUrl: Map<string, string>;
  /** Resources per `${domainId}:${YYYY-MM-DD}`; a pending promise dedupes concurrent requests. */
  daily: Map<string, Promise<Resource[]>>;
  /** Generated quiz per resource id, so a retry or refresh doesn't spend quota again. */
  quizzes: Map<string, Promise<Quiz>>;
  /** Open-ended "explain it" question per resource id. */
  explainQuestions: Map<string, Promise<string>>;
}

// Kept on globalThis so dev-server hot reloads don't wipe the cache.
// Bump the key when the Store shape changes.
const g = globalThis as typeof globalThis & { __levelreadStoreV3?: Store };
const store: Store = (g.__levelreadStoreV3 ??= {
  resources: new Map(),
  idsByUrl: new Map(),
  daily: new Map(),
  quizzes: new Map(),
  explainQuestions: new Map(),
});

export function saveResource(entry: StoredResource, normalizedUrl: string): void {
  store.resources.set(entry.resource.id, entry);
  store.idsByUrl.set(normalizedUrl, entry.resource.id);
}

export function getStoredResource(resourceId: string): StoredResource | undefined {
  return store.resources.get(resourceId);
}

export function getStoredResourceByUrl(normalizedUrl: string): StoredResource | undefined {
  const id = store.idsByUrl.get(normalizedUrl);
  return id ? store.resources.get(id) : undefined;
}

/** Returns the cached promise for `key`, or runs `build` once; failed builds are not cached. */
function memoize<T>(map: Map<string, Promise<T>>, key: string, build: () => Promise<T>): Promise<T> {
  let pending = map.get(key);
  if (!pending) {
    pending = build();
    map.set(key, pending);
    pending.catch(() => map.delete(key));
  }
  return pending;
}

export function cachedDaily(key: string, build: () => Promise<Resource[]>): Promise<Resource[]> {
  const day = key.split(":")[1];
  for (const k of store.daily.keys()) {
    if (k.split(":")[1] !== day) store.daily.delete(k); // drop previous days
  }
  return memoize(store.daily, key, build);
}

export function cachedQuiz(resourceId: string, build: () => Promise<Quiz>): Promise<Quiz> {
  return memoize(store.quizzes, resourceId, build);
}

export function cachedExplainQuestion(resourceId: string, build: () => Promise<string>): Promise<string> {
  return memoize(store.explainQuestions, resourceId, build);
}

/** The explain question already generated for a resource, if any. */
export function peekExplainQuestion(resourceId: string): Promise<string> | undefined {
  return store.explainQuestions.get(resourceId);
}
