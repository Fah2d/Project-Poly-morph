// Client-side helper for calling our JSON route handlers.

/** Error from one of our routes, carrying the server's error code (e.g. "rate_limited"). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly retryAfterSec?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface ErrorBody {
  error?: { code?: string; message?: string; retryAfterSec?: number };
}

/** POSTs JSON and returns the parsed body; throws ApiError with the server's message on failure. */
export async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError("Can't reach the server. Check your connection and try again.", "network");
  }
  const data = (await res.json().catch(() => null)) as (T & ErrorBody) | null;
  if (!res.ok || !data) {
    const e = data?.error;
    throw new ApiError(e?.message ?? "Something went wrong. Try again.", e?.code ?? "unknown", e?.retryAfterSec);
  }
  return data;
}

/** Error details for display, from anything a fetch might throw. */
export function toApiError(err: unknown): ApiError {
  return err instanceof ApiError ? err : new ApiError((err as Error)?.message ?? "Something went wrong.", "unknown");
}
