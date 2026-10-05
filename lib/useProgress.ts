"use client";

import { useSyncExternalStore } from "react";
import { getServerProgress, loadProgress, subscribeProgress } from "./storage";
import type { Progress } from "./types";

/** Progress from localStorage; empty during SSR and the first hydration pass. */
export function useProgress(): Progress {
  return useSyncExternalStore(subscribeProgress, loadProgress, getServerProgress);
}

const noopSubscribe = () => () => {};

/** False during SSR and hydration, true once running in the browser. */
export function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
