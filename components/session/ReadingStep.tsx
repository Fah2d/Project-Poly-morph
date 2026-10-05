import { SOURCE_LABELS } from "@/components/ResourceCard";
import type { Domain, Resource } from "@/lib/types";

interface Props {
  resource: Resource;
  domain: Domain;
  onDone: () => void;
}

export default function ReadingStep({ resource, domain, onDone }: Props) {
  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">{SOURCE_LABELS[resource.source]}</span>
        <span className="rounded-full px-3 py-1 text-white" style={{ backgroundColor: domain.color }}>
          ~{resource.readMinutes} min read
        </span>
      </div>
      <h1 className="text-2xl font-black leading-tight">{resource.title}</h1>
      <p className="text-slate-600">{resource.summary}</p>
      <a
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full border-2 px-5 py-2 font-bold transition hover:-translate-y-0.5"
        style={{ borderColor: domain.color, color: domain.color }}
      >
        Open the article ↗
      </a>
      <div className="space-y-3 border-t border-slate-100 pt-5">
        <button
          type="button"
          onClick={onDone}
          className="w-full rounded-full px-6 py-3 text-lg font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg sm:w-auto"
          style={{ backgroundColor: domain.color }}
        >
          I finished reading ✓
        </button>
        <p className="text-sm text-slate-500">
          Honor system: we don&apos;t check. The quiz only asks about this article, so reading it pays off.
        </p>
      </div>
    </section>
  );
}
