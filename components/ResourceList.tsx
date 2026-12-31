"use client";

import { useEffect } from "react";
import { todayKey } from "@/lib/domains";
import { findCompletedSession, getTodaysPicks, saveResourcePicks } from "@/lib/storage";
import type { Resource } from "@/lib/types";
import { usePostJson } from "@/lib/usePostJson";
import { useHydrated, useProgress } from "@/lib/useProgress";
import ErrorCard from "./ErrorCard";
import ResourceCard from "./ResourceCard";

export default function ResourceList({ domainId }: { domainId: string }) {
  const { state, retry } = usePostJson<{ resources: Resource[] }>("/api/resources", { domainId });
  const hydrated = useHydrated();
  const progress = useProgress();
  // Today's resources from an earlier visit show instantly while the server answers.
  const cached = hydrated ? getTodaysPicks(progress, todayKey())?.resources[domainId] : undefined;
  const fresh = state.status === "ready" ? state.data.resources : undefined;

  useEffect(() => {
    if (fresh) saveResourcePicks(todayKey(), domainId, fresh);
  }, [fresh, domainId]);

  const resources = fresh ?? (state.status === "loading" ? cached : undefined);
  if (resources) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {resources.map((r) => (
          <ResourceCard key={r.id} resource={r} completed={findCompletedSession(progress, r.id)} />
        ))}
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-label="Finding articles">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-56 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="h-5 w-20 animate-pulse rounded-full bg-slate-200" />
            <div className="h-6 w-4/5 animate-pulse rounded bg-slate-200" />
            <div className="h-4 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-4 w-11/12 animate-pulse rounded bg-slate-100" />
            <div className="mt-auto h-4 w-24 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    );
  }

  return state.status === "error" ? <ErrorCard error={state.error} onRetry={retry} /> : null;
}
