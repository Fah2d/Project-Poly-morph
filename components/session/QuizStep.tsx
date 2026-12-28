"use client";

import { useState } from "react";
import ErrorCard from "@/components/ErrorCard";
import { focusOnMount } from "@/lib/focus";
import type { Domain, Quiz } from "@/lib/types";
import { usePostJson } from "@/lib/usePostJson";
import QuizQuestion from "./QuizQuestion";
import QuizResult from "./QuizResult";

interface Props {
  resourceId: string;
  domain: Domain;
  onContinue: (correct: number) => void;
}

export default function QuizStep({ resourceId, domain, onContinue }: Props) {
  const { state, retry } = usePostJson<{ quiz: Quiz }>("/api/quiz", { resourceId });
  const [index, setIndex] = useState(0);
  const [correct, setCorrect] = useState(0);

  if (state.status === "loading") {
    return (
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6" aria-busy="true">
        <p ref={focusOnMount} tabIndex={-1} className="font-bold text-slate-600 outline-none">
          Writing your quiz…
        </p>
        <div className="h-6 w-4/5 animate-pulse rounded bg-slate-200" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-xl bg-slate-100" />
        ))}
      </div>
    );
  }

  if (state.status === "error") return <ErrorCard error={state.error} onRetry={retry} />;

  const { questions } = state.data.quiz;
  if (index >= questions.length) {
    return (
      <QuizResult correct={correct} total={questions.length} domain={domain} onContinue={() => onContinue(correct)} />
    );
  }

  return (
    <QuizQuestion
      key={index}
      question={questions[index]}
      number={index + 1}
      total={questions.length}
      domain={domain}
      onNext={(wasCorrect) => {
        if (wasCorrect) setCorrect((c) => c + 1);
        setIndex((i) => i + 1);
      }}
    />
  );
}
