import { QUIZ_XP_PER_CORRECT, quizXp } from "@/lib/xp";
import type { Domain } from "@/lib/types";
import ContinueButton from "./ContinueButton";
import XpGain from "./XpGain";

interface Props {
  correct: number;
  total: number;
  domain: Domain;
  onContinue: () => void;
}

function cheer(correct: number, total: number): string {
  if (correct === total) return "Perfect score! 🏆";
  if (correct >= total - 1) return "Great reading! 🎉";
  if (correct >= total / 2) return "Nice work! 👍";
  return "Every quiz makes the next one easier. 💪";
}

export default function QuizResult({ correct, total, domain, onContinue }: Props) {
  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-5xl" aria-hidden>{domain.emoji}</p>
      <h2 className="text-2xl font-black">{cheer(correct, total)}</h2>
      <p className="text-lg font-bold text-slate-700">
        You got {correct} of {total} right.
      </p>
      <XpGain xp={quizXp(correct)} maxXp={total * QUIZ_XP_PER_CORRECT} color={domain.color} label="Quiz XP" />
      <ContinueButton color={domain.color} onClick={onContinue}>
        Next: explain it →
      </ContinueButton>
    </section>
  );
}
