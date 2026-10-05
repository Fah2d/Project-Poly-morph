"use client";

import { useState } from "react";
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

function optionClass(i: number, picked: number | null, correctIndex: number): string {
  if (picked === null) return "border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50";
  if (i === correctIndex) return "border-emerald-500 bg-emerald-50 text-emerald-900";
  if (i === picked) return "border-rose-500 bg-rose-50 text-rose-900";
  return "border-slate-200 bg-white opacity-60";
}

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
      <h2 className="text-xl font-extrabold leading-snug">{question.question}</h2>
      <ul className="space-y-2">
        {question.options.map((option, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={answered}
              onClick={() => setPicked(i)}
              className={`flex w-full items-start gap-3 rounded-xl border-2 p-3 text-left font-semibold transition ${optionClass(i, picked, question.correctIndex)}`}
            >
              <span className="shrink-0 font-black">{LETTERS[i]}</span>
              <span>{option}</span>
            </button>
          </li>
        ))}
      </ul>
      {answered && (
        <div
          role="status"
          className={`space-y-2 rounded-xl p-4 ${isCorrect ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}
        >
          <p className="font-extrabold">{isCorrect ? `Correct! +${QUIZ_XP_PER_CORRECT} XP` : "Not quite."}</p>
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
