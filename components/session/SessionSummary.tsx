import Link from "next/link";
import LevelBar from "@/components/LevelBar";
import { focusOnMount } from "@/lib/focus";
import type { Domain, Session } from "@/lib/types";
import { useProgress } from "@/lib/useProgress";
import { COMPLETION_BONUS_XP, EXPLAIN_XP_PER_POINT, FRIEND_XP_PER_POINT, levelInfo, QUIZ_XP_PER_CORRECT } from "@/lib/xp";

interface Props {
  session: Session;
  domain: Domain;
  /** False when revisiting a resource that was finished earlier. */
  justFinished: boolean;
  /** True when the browser refused to store the session, so its XP is not kept. */
  notSaved?: boolean;
}

export default function SessionSummary({ session, domain, justFinished, notSaved = false }: Props) {
  const domainXp = useProgress().domainXp[domain.id] ?? 0;
  const rows = [
    { label: "Quiz", xp: session.xp.quiz, max: 5 * QUIZ_XP_PER_CORRECT },
    { label: "Explain it", xp: session.xp.explain, max: 10 * EXPLAIN_XP_PER_POINT },
    { label: "Tell a friend", xp: session.xp.friend, max: 10 * FRIEND_XP_PER_POINT },
    { label: "Completion bonus", xp: session.xp.bonus, max: COMPLETION_BONUS_XP },
  ];

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-2 text-center">
        <p className="text-5xl" aria-hidden>{justFinished ? "🎉" : domain.emoji}</p>
        {/* Only move focus when arriving from the last step, not when the page opens on an old summary. */}
        <h2
          ref={justFinished ? focusOnMount : undefined}
          tabIndex={justFinished ? -1 : undefined}
          className="text-2xl font-black outline-none"
        >
          {justFinished ? "Session complete!" : "You've already completed this one"}
        </h2>
        <p className="text-slate-600">{session.resourceTitle}</p>
        {!justFinished && (
          <p className="text-sm text-slate-500">
            Finished on {new Date(session.date).toLocaleDateString()}. Each article can be completed once; pick a new one to
            keep earning XP.
          </p>
        )}
      </div>
      {notSaved && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <span className="font-bold">Your progress couldn&apos;t be saved.</span> This browser blocked or ran out of local
          storage, so this XP won&apos;t count toward your levels. Allow site data for this page (or leave private
          browsing) to keep future progress.
        </p>
      )}
      <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between px-4 py-3">
            <dt className="font-semibold text-slate-700">{r.label}</dt>
            <dd className="font-bold">
              +{r.xp} <span className="text-sm text-slate-500">/ {r.max}</span>
            </dd>
          </div>
        ))}
        <div className="flex items-center justify-between px-4 py-3">
          <dt className="text-lg font-black">Total</dt>
          <dd className="animate-pop text-2xl font-black" style={{ color: domain.color }}>
            +{session.totalXp} XP
          </dd>
        </div>
      </dl>
      <div className="space-y-2 rounded-xl bg-slate-50 p-4">
        <p className="text-sm font-bold text-slate-600">
          {domain.emoji} {domain.name}: {domainXp} XP
        </p>
        <LevelBar info={levelInfo(domainXp)} color={domain.color} label={domain.name} />
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href={`/domain/${domain.id}`}
          className="rounded-full px-5 py-2 font-bold text-white"
          style={{ backgroundColor: domain.color }}
        >
          More {domain.name}
        </Link>
        <Link href="/" className="rounded-full border-2 border-slate-300 px-5 py-2 font-bold text-slate-700">
          All domains
        </Link>
      </div>
    </section>
  );
}
