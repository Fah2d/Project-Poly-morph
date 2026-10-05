import Link from "next/link";
import type { Resource, SourceId } from "@/lib/types";

export const SOURCE_LABELS: Record<SourceId, string> = {
  wikipedia: "Wikipedia",
  devto: "DEV",
  hackernews: "Hacker News",
  reddit: "Reddit",
  web: "Web",
};

export default function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <Link
      href={`/session/${resource.id}`}
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
    >
      <span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
        {SOURCE_LABELS[resource.source]}
      </span>
      <h2 className="text-lg font-extrabold leading-snug">{resource.title}</h2>
      <p className="text-sm text-slate-600">{resource.summary}</p>
      <span className="mt-auto text-sm font-semibold text-violet-700">~{resource.readMinutes} min read</span>
    </Link>
  );
}
