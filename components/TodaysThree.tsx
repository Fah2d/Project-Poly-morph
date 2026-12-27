"use client";

import { useEffect } from "react";
import { getDailyDomains, getDomain, todayKey } from "@/lib/domains";
import { getTodaysPicks, saveDomainPicks } from "@/lib/storage";
import type { Domain } from "@/lib/types";
import { useHydrated, useProgress } from "@/lib/useProgress";
import DomainCard from "./DomainCard";

export default function TodaysThree() {
  // Date is read on the client so "today" is the user's local day.
  const hydrated = useHydrated();
  const progress = useProgress();
  const dateKey = hydrated ? todayKey() : null;
  const saved = dateKey ? getTodaysPicks(progress, dateKey) : null;
  // Picks can exist with no domains yet when a domain page was opened before the home page today.
  const hasSavedDomains = !!saved?.domainIds.length;
  const savedDomains = saved?.domainIds.map(getDomain).filter((d): d is Domain => !!d) ?? [];
  const domains: Domain[] = !dateKey ? [] : savedDomains.length ? savedDomains : getDailyDomains(dateKey);

  useEffect(() => {
    if (dateKey && !hasSavedDomains) saveDomainPicks(dateKey, getDailyDomains(dateKey).map((d) => d.id));
  }, [dateKey, hasSavedDomains]);

  if (!dateKey) {
    return (
      <div className="grid gap-4 sm:grid-cols-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="min-h-40 animate-pulse rounded-2xl bg-slate-200" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {domains.map((d) => (
        <DomainCard key={d.id} domain={d} size="big" />
      ))}
    </div>
  );
}
