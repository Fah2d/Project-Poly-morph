"use client";

import { useCallback, useEffect, useState } from "react";
import { postJson, toApiError, type ApiError } from "./api";

export type FetchState<T> = { status: "loading" } | { status: "error"; error: ApiError } | { status: "ready"; data: T };

/**
 * POSTs `body` to `path` on mount and whenever `body` changes (compared as JSON).
 * `retry()` resets to loading and fetches again.
 */
export function usePostJson<T>(path: string, body: unknown): { state: FetchState<T>; retry: () => void } {
  const [state, setState] = useState<FetchState<T>>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const bodyJson = JSON.stringify(body);

  useEffect(() => {
    const controller = new AbortController();
    postJson<T>(path, JSON.parse(bodyJson), controller.signal)
      .then((data) => setState({ status: "ready", data }))
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setState({ status: "error", error: toApiError(err) });
      });
    return () => controller.abort();
  }, [path, bodyJson, attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((a) => a + 1);
  }, []);

  return { state, retry };
}
