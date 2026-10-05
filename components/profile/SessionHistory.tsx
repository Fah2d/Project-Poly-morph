import { getDomain } from "@/lib/domains";
import type { Session } from "@/lib/types";

export default function SessionHistory({ sessions }: { sessions: Session[] }) {
  const history = [...sessions].filter((s) => s.completed).sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-black">Session history</h2>
      {history.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-slate-600">No sessions yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {history.map((s) => {
            const domain = getDomain(s.domainId);
            return (
              <li key={s.id} className="flex items-center gap-3 p-4">
                <span className="text-2xl" aria-hidden>
                  {domain?.emoji ?? "📄"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.resourceTitle}</p>
                  <p className="text-sm text-slate-500">
                    <time dateTime={s.date}>{new Date(s.date).toLocaleDateString()}</time> · {domain?.name ?? s.domainId}
                  </p>
                </div>
                <span className="shrink-0 font-black" style={{ color: domain?.color }}>
                  +{s.totalXp} XP
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
