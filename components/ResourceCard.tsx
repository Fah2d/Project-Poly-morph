import Link from "next/link";
import type { Resource, Session, SourceId } from "@/lib/types";

export const SOURCE_LABELS: Record<SourceId, string> = {
  wikipedia: "Wikipedia",
  devto: "DEV",
  hackernews: "Hacker News",
  reddit: "Reddit",
  web: "Web",
};

interface Props {
  resource: Resource;
  /** The finished session for this article, if the learner already completed it. */
  completed?: Session;
}

export default function ResourceCard({ resource, completed }: Props) {
  return (
    <Link
      href={`/session/${resource.id}`}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {SOURCE_LABELS[resource.source]}
        </span>
        {completed && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            <span aria-hidden>✓ </span>Completed · +{completed.totalXp} XP
          </span>
        )}
      </div>
      <h2 className="text-lg font-extrabold leading-snug">{resource.title}</h2>
      <p className="text-sm text-slate-600">{resource.summary}</p>
      <span className="mt-auto text-sm font-semibold text-violet-700">
        {completed ? "View your summary →" : `~${resource.readMinutes} min read`}
      </span>
    </Link>
  );
}
