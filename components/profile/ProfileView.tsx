"use client";

import { DOMAINS } from "@/lib/domains";
import { useHydrated, useProgress } from "@/lib/useProgress";
import { levelInfo, totalXp } from "@/lib/xp";
import { OVERALL_COLOR } from "@/components/HeaderXp";
import LevelBar from "@/components/LevelBar";
import DomainLevels from "./DomainLevels";
import ResetProgress from "./ResetProgress";
import SessionHistory from "./SessionHistory";

export default function ProfileView() {
  const hydrated = useHydrated();
  const progress = useProgress();

  if (!hydrated) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  const overall = levelInfo(totalXp(progress.domainXp));
  const completed = progress.sessions.filter((s) => s.completed).length;

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl p-6 text-white shadow-md" style={{ backgroundColor: OVERALL_COLOR }}>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide">Overall level</p>
            <h1 className="text-5xl font-black">Level {overall.level}</h1>
          </div>
          <p className="font-bold sm:text-right">
            {overall.totalXp} XP total
            <br />
            <span className="text-sm">
              {completed} session{completed === 1 ? "" : "s"} completed
            </span>
          </p>
        </div>
        <div className="rounded-xl bg-white/95 p-3 text-slate-900">
          <LevelBar info={overall} color={OVERALL_COLOR} label="Overall level" />
        </div>
      </section>
      <DomainLevels domainXp={progress.domainXp} domains={DOMAINS} />
      <SessionHistory sessions={progress.sessions} />
      <ResetProgress disabled={overall.totalXp === 0 && progress.sessions.length === 0} />
    </div>
  );
}
