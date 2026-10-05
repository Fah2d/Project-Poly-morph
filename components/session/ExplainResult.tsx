import type { Domain, Grade } from "@/lib/types";
import { EXPLAIN_XP_PER_POINT, explainXp } from "@/lib/xp";
import ContinueButton from "./ContinueButton";
import XpGain from "./XpGain";

function headline(score: number): string {
  if (score >= 9) return "Brilliant explanation! 🌟";
  if (score >= 7) return "You really get it! 🎉";
  if (score >= 4) return "Good start! 👍";
  return "Keep at it! 💪";
}

interface Props {
  grade: Grade;
  domain: Domain;
  onContinue: () => void;
}

export default function ExplainResult({ grade, domain, onContinue }: Props) {
  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-5xl font-black" style={{ color: domain.color }}>
        {grade.score}
        <span className="text-2xl text-slate-500">/10</span>
      </p>
      <h2 className="text-2xl font-black">{headline(grade.score)}</h2>
      <p className="mx-auto max-w-prose text-left text-slate-700">{grade.feedback}</p>
      <XpGain xp={explainXp(grade.score)} maxXp={10 * EXPLAIN_XP_PER_POINT} color={domain.color} label="Explain XP" />
      <ContinueButton color={domain.color} onClick={onContinue}>
        Next: tell a friend →
      </ContinueButton>
    </section>
  );
}
