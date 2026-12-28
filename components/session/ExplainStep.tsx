"use client";

import { useState } from "react";
import ErrorCard from "@/components/ErrorCard";
import { postJson, toApiError, type ApiError } from "@/lib/api";
import { focusOnMount } from "@/lib/focus";
import type { Domain, Grade } from "@/lib/types";
import { usePostJson } from "@/lib/usePostJson";
import ExplainResult from "./ExplainResult";

const MIN_WORDS = 20;
const MAX_CHARS = 4000;

type Grading = { status: "idle" } | { status: "grading" } | { status: "error"; error: ApiError } | { status: "done"; grade: Grade };

function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

interface Props {
  resourceId: string;
  domain: Domain;
  onContinue: (score: number) => void;
}

export default function ExplainStep({ resourceId, domain, onContinue }: Props) {
  const { state, retry } = usePostJson<{ question: string }>("/api/explain-question", { resourceId });
  const [answer, setAnswer] = useState("");
  const [grading, setGrading] = useState<Grading>({ status: "idle" });

  if (state.status === "loading") {
    return (
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6" aria-busy="true">
        <p ref={focusOnMount} tabIndex={-1} className="font-bold text-slate-600 outline-none">
          Thinking of a good question…
        </p>
        <div className="h-6 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
      </div>
    );
  }
  if (state.status === "error") return <ErrorCard error={state.error} onRetry={retry} />;

  const { question } = state.data;
  if (grading.status === "done") {
    const { grade } = grading;
    return <ExplainResult grade={grade} domain={domain} onContinue={() => onContinue(grade.score)} />;
  }

  const words = wordCount(answer);
  const busy = grading.status === "grading";

  async function submit() {
    setGrading({ status: "grading" });
    try {
      const { grade } = await postJson<{ grade: Grade }>("/api/grade-explain", { resourceId, question, answer });
      setGrading({ status: "done", grade });
    } catch (err) {
      setGrading({ status: "error", error: toApiError(err) });
    }
  }

  return (
    <form
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (words >= MIN_WORDS && !busy) void submit();
      }}
    >
      <p className="text-sm font-bold uppercase tracking-wide text-slate-500">Explain it in your own words</p>
      <h2 ref={focusOnMount} tabIndex={-1} className="text-xl font-extrabold leading-snug outline-none">
        {question}
      </h2>
      <label htmlFor="explain-answer" className="sr-only">
        Your answer
      </label>
      <textarea
        id="explain-answer"
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        maxLength={MAX_CHARS}
        rows={7}
        disabled={busy}
        placeholder="Imagine explaining it to someone who hasn't read the article…"
        className="w-full rounded-xl border-2 border-slate-200 p-3 text-base outline-none placeholder:text-slate-500 focus:border-violet-500 focus-visible:ring-2 focus-visible:ring-violet-300 disabled:opacity-60"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className={`text-sm font-bold ${words >= MIN_WORDS ? "text-emerald-700" : "text-slate-500"}`} aria-live="polite">
          {words} / {MIN_WORDS} words{words >= MIN_WORDS ? " ✓" : ""}
        </span>
        <button
          type="submit"
          disabled={words < MIN_WORDS || busy}
          className="rounded-full px-6 py-3 font-extrabold text-white shadow-md transition enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
          style={{ backgroundColor: domain.color }}
        >
          {busy ? "Grading…" : "Submit answer"}
        </button>
      </div>
      {grading.status === "error" && (
        <div className="space-y-2">
          <ErrorCard error={grading.error} />
          <p className="text-sm text-slate-600">Your answer is still here; submit again when ready.</p>
        </div>
      )}
    </form>
  );
}
