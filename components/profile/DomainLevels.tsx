import Link from "next/link";
import LevelBar from "@/components/LevelBar";
import type { Domain } from "@/lib/types";
import { levelInfo } from "@/lib/xp";

interface Props {
  domainXp: Record<string, number>;
  domains: Domain[];
}

export default function DomainLevels({ domainXp, domains }: Props) {
  const started = domains.filter((d) => (domainXp[d.id] ?? 0) > 0).sort((a, b) => domainXp[b.id] - domainXp[a.id]);
  const locked = domains.filter((d) => !((domainXp[d.id] ?? 0) > 0));

  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-black">Domains</h2>
      {started.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-slate-600">
          No domain XP yet. Finish a session to unlock your first domain.
        </p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {started.map((d) => (
          <li key={d.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/domain/${d.id}`} className="font-extrabold hover:underline">
                <span aria-hidden>{d.emoji}</span> {d.name}
              </Link>
              <span className="text-sm font-bold text-slate-500">{domainXp[d.id]} XP</span>
            </div>
            <LevelBar info={levelInfo(domainXp[d.id])} color={d.color} label={d.name} />
          </li>
        ))}
      </ul>
      {locked.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">Locked · {locked.length}</h3>
          <ul className="flex flex-wrap gap-2">
            {locked.map((d) => (
              <li key={d.id}>
                <Link
                  href={`/domain/${d.id}`}
                  className="flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1 text-sm font-semibold text-slate-600 grayscale transition hover:grayscale-0"
                  title={`${d.name}: no XP yet`}
                >
                  <span aria-hidden>🔒 {d.emoji}</span> {d.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
