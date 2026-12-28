"use client";

import { useState } from "react";
import { focusOnMount } from "@/lib/focus";
import type { Domain, Question } from "@/lib/types";
import { QUIZ_XP_PER_CORRECT } from "@/lib/xp";

interface Props {
  question: Question;
  number: number;
  total: number;
  domain: Domain;
  onNext: (wasCorrect: boolean) => void;
}

const LETTERS = ["A", "B", "C", "D"];

type OptionState = "open" | "correct" | "wrong" | "other";

function optionState(i: number, picked: number | null, correctIndex: number): OptionState {
  if (picked === null) return "open";
  if (i === correctIndex) return "correct";
  return i === picked ? "wrong" : "other";
}

const OPTION_CLASS: Record<OptionState, string> = {
  open: "border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50",
  correct: "border-emerald-500 bg-emerald-50 text-emerald-900",
  wrong: "border-rose-500 bg-rose-50 text-rose-900",
  other: "border-slate-200 bg-white opacity-60",
};

/** Shown next to an answered option so right/wrong doesn't rely on color alone. */
const OPTION_MARK: Partial<Record<OptionState, { icon: string; label: string }>> = {
  correct: { icon: "✓", label: "Correct answer" },
  wrong: { icon: "✗", label: "Your answer, incorrect" },
};

export default function QuizQuestion({ question, number, total, domain, onNext }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const isCorrect = picked === question.correctIndex;

  return (
    <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between text-sm font-bold text-slate-500">
        <span>
          Question {number} of {total}
        </span>
        <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-200" aria-hidden>
          <div className="h-full rounded-full" style={{ width: `${((number - 1) / total) * 100}%`, backgroundColor: domain.color }} />
        </div>
      </div>
      <h2 ref={focusOnMount} tabIndex={-1} className="text-xl font-extrabold leading-snug outline-none">
        {question.question}
      </h2>
      <ul className="space-y-2">
        {question.options.map((option, i) => {
          const state = optionState(i, picked, question.correctIndex);
          const mark = OPTION_MARK[state];
          return (
            <li key={i}>
              <button
                type="button"
                disabled={answered}
                onClick={() => setPicked(i)}
                className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left font-semibold transition ${OPTION_CLASS[state]}`}
              >
                <span className="shrink-0 font-black">{LETTERS[i]}</span>
                <span className="flex-1">{option}</span>
                {mark && (
                  <span className="shrink-0 font-black">
                    <span aria-hidden>{mark.icon}</span>
                    <span className="sr-only">({mark.label})</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div
          role="status"
          className={`space-y-2 rounded-xl p-4 ${isCorrect ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}
        >
          <p className="font-extrabold">{isCorrect
              ? `Correct! +${QUIZ_XP_PER_CORRECT} XP`
              : `Not quite. The answer is ${LETTERS[question.correctIndex]}.`}</p>
          <p>{question.explanation}</p>
          <blockquote className="border-l-4 border-current/30 pl-3 text-sm italic">
            “{question.evidence}”
          </blockquote>
          <button
            type="button"
            onClick={() => onNext(isCorrect)}
            className="mt-2 rounded-full px-5 py-2 font-bold text-white"
            style={{ backgroundColor: domain.color }}
            autoFocus
          >
            {number < total ? "Next question →" : "See my score →"}
          </button>
        </div>
      )}
    </section>
  );
}
