import "server-only";
import { getStoredResource, type StoredResource } from "./resourceStore";

/** Caps prompt size for very long articles; Gemini then sees this part only. */
export const MAX_ARTICLE_WORDS = 8000;

export class ResourceNotFoundError extends Error {
  readonly code = "not_found";
  constructor() {
    super("This article is no longer cached on the server. Pick it again from the domain page.");
    this.name = "ResourceNotFoundError";
  }
}

export function requireResource(resourceId: string): StoredResource {
  const stored = getStoredResource(resourceId);
  if (!stored) throw new ResourceNotFoundError();
  return stored;
}

export function excerpt(text: string, maxWords = MAX_ARTICLE_WORDS): string {
  return text.split(/\s+/).slice(0, maxWords).join(" ");
}
