"use client";

import Link from "next/link";
import { useHydrated, useProgress } from "@/lib/useProgress";
import { levelInfo, totalXp } from "@/lib/xp";
import LevelBar from "./LevelBar";

export const OVERALL_COLOR = "#6d28d9";

export default function HeaderXp() {
  const hydrated = useHydrated();
  const progress = useProgress();
  if (!hydrated) return <div className="h-6 w-36 animate-pulse rounded-full bg-slate-200" aria-hidden />;

  const info = levelInfo(totalXp(progress.domainXp));
  return (
    <Link href="/profile" className="block w-36 rounded-full transition hover:opacity-80 sm:w-48" title="Your profile">
      <LevelBar info={info} color={OVERALL_COLOR} label="Overall level" size="sm" />
    </Link>
  );
}
