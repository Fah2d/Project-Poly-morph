"use client";

import { useState } from "react";
import { randomId } from "@/lib/id";
import { completeSession, findCompletedSession, type CompletedSession } from "@/lib/storage";
import type { Domain, Grade, Resource, Session } from "@/lib/types";
import { useHydrated, useProgress } from "@/lib/useProgress";
import { COMPLETION_BONUS_XP, explainXp, friendXp, quizXp } from "@/lib/xp";
import ExplainStep from "./ExplainStep";
import FriendResult from "./FriendResult";
import FriendStep from "./FriendStep";
import QuizStep from "./QuizStep";
import ReadingStep from "./ReadingStep";
import SessionSummary from "./SessionSummary";

const STAGES = [
  { id: "reading", label: "Read" },
  { id: "quiz", label: "Quiz" },
  { id: "explain", label: "Explain" },
  { id: "friend", label: "Tell a friend" },
] as const;
type Stage = (typeof STAGES)[number]["id"] | "summary";

interface Scores {
  quizCorrect: number;
  explainScore: number;
}

export default function SessionFlow({ resource, domain }: { resource: Resource; domain: Domain }) {
  const hydrated = useHydrated();
  const completed = findCompletedSession(useProgress(), resource.id);
  const [stage, setStage] = useState<Stage>("reading");
  const [scores, setScores] = useState<Scores>({ quizCorrect: 0, explainScore: 0 });
  const [friendGrade, setFriendGrade] = useState<Grade | null>(null);
  const [finished, setFinished] = useState<CompletedSession | null>(null);

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200" aria-busy="true" />;
  }

  function finish(grade: Grade) {
    const xp = {
      quiz: quizXp(scores.quizCorrect),
      explain: explainXp(scores.explainScore),
      friend: friendXp(grade.score),
      bonus: COMPLETION_BONUS_XP,
    };
    const session: Session = {
      id: randomId(),
      date: new Date().toISOString(),
      domainId: domain.id,
      resourceId: resource.id,
      resourceTitle: resource.title,
      xp,
      totalXp: xp.quiz + xp.explain + xp.friend + xp.bonus,
      completed: true,
    };
    // No-op if this resource was already completed (e.g. in another tab).
    setFinished(completeSession(session));
    setFriendGrade(grade);
  }

  // A finished resource always shows its summary, except right after grading the last step.
  // If storage failed, `completed` stays empty, so fall back to the session just finished.
  const summary = completed ?? (stage === "summary" ? finished?.session : undefined);
  if (summary && !(stage === "friend" && friendGrade)) {
    return (
      <SessionSummary
        session={summary}
        domain={domain}
        justFinished={stage === "summary"}
        notSaved={stage === "summary" && finished?.saved === false}
      />
    );
  }

  return (
    <div className="space-y-6">
      <ol className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wide" aria-label="Session steps">
        {STAGES.map((s, i) => (
          <li
            key={s.id}
            aria-current={stage === s.id ? "step" : undefined}
            className={`rounded-full px-3 py-1 ${stage === s.id ? "text-white" : "bg-slate-200 text-slate-600"}`}
            style={stage === s.id ? { backgroundColor: domain.color } : undefined}
          >
            {i + 1}. {s.label}
          </li>
        ))}
      </ol>
      {stage === "reading" && <ReadingStep resource={resource} domain={domain} onDone={() => setStage("quiz")} />}
      {stage === "quiz" && (
        <QuizStep
          resourceId={resource.id}
          domain={domain}
          onContinue={(quizCorrect) => {
            setScores((s) => ({ ...s, quizCorrect }));
            setStage("explain");
          }}
        />
      )}
      {stage === "explain" && (
        <ExplainStep
          resourceId={resource.id}
          domain={domain}
          onContinue={(explainScore) => {
            setScores((s) => ({ ...s, explainScore }));
            setStage("friend");
          }}
        />
      )}
      {stage === "friend" &&
        (friendGrade ? (
          <FriendResult grade={friendGrade} domain={domain} onContinue={() => setStage("summary")} />
        ) : (
          <FriendStep resourceId={resource.id} domain={domain} onGraded={finish} />
        ))}
    </div>
  );
}
