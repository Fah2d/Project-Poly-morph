import type { Domain, Grade } from "@/lib/types";
import { FRIEND_XP_PER_POINT, friendXp } from "@/lib/xp";
import ContinueButton from "./ContinueButton";
import XpGain from "./XpGain";

interface Props {
  grade: Grade;
  domain: Domain;
  onContinue: () => void;
}

export default function FriendResult({ grade, domain, onContinue }: Props) {
  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
      <p className="text-5xl font-black" style={{ color: domain.color }}>
        {grade.score}
        <span className="text-2xl text-slate-500">/10</span>
      </p>
      <h2 className="text-2xl font-black">{grade.score >= 7 ? "Great teaching! 🗣️" : "Thanks for sharing! 💬"}</h2>
      <p className="mx-auto max-w-prose text-left text-slate-700">{grade.feedback}</p>
      <XpGain xp={friendXp(grade.score)} maxXp={10 * FRIEND_XP_PER_POINT} color={domain.color} label="Tell a friend XP" />
      <ContinueButton color={domain.color} onClick={onContinue}>
        See my session summary →
      </ContinueButton>
    </section>
  );
}
