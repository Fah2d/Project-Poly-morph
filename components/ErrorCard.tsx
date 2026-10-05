"use client";

import { useEffect, useState } from "react";
import type { ApiError } from "@/lib/api";

interface Props {
  error: ApiError;
  onRetry?: () => void;
}

const COPY: Record<string, { emoji: string; title: string }> = {
  rate_limited: { emoji: "⏳", title: "Gemini needs a breather" },
  busy: { emoji: "🚦", title: "Gemini is busy right now" },
  network: { emoji: "📡", title: "You seem to be offline" },
  not_found: { emoji: "🔎", title: "We lost track of that" },
};

/** Seconds left before retrying makes sense; only for short waits (long ones are daily limits). */
function useCountdown(seconds: number | undefined): number {
  const [left, setLeft] = useState(seconds && seconds <= 120 ? seconds : 0);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return left;
}

export default function ErrorCard({ error, onRetry }: Props) {
  const soft = error.code === "rate_limited" || error.code === "busy";
  const copy = COPY[error.code] ?? { emoji: "😕", title: "Something went wrong" };
  const wait = useCountdown(error.code === "rate_limited" ? error.retryAfterSec : undefined);

  return (
    <div
      role="alert"
      className={`flex flex-col items-start gap-3 rounded-2xl border p-5 ${
        soft ? "border-amber-200 bg-amber-50 text-amber-950" : "border-rose-200 bg-rose-50 text-rose-900"
      }`}
    >
      <p className="flex items-center gap-2 text-lg font-black">
        <span aria-hidden>{copy.emoji}</span> {copy.title}
      </p>
      <p className="font-semibold">{error.message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={wait > 0}
          className={`rounded-full px-5 py-2 text-sm font-bold text-white disabled:cursor-wait ${
            soft ? "bg-amber-800 enabled:hover:bg-amber-900" : "bg-rose-700 enabled:hover:bg-rose-800"
          }`}
        >
          {wait > 0 ? `Try again in ${wait}s` : "Try again"}
        </button>
      )}
    </div>
  );
}
