"use client";

import { useState } from "react";
import { resetProgress } from "@/lib/storage";

export default function ResetProgress({ disabled }: { disabled: boolean }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <section className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-5">
      <h2 className="text-lg font-black text-rose-900">Reset progress</h2>
      {confirming ? (
        <div role="alertdialog" aria-labelledby="reset-question" className="space-y-3">
          <p id="reset-question" className="font-semibold text-rose-900">
            Delete all XP, levels, and session history? This can&apos;t be undone.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                resetProgress();
                setConfirming(false);
              }}
              className="rounded-full bg-rose-700 px-5 py-2 font-bold text-white hover:bg-rose-800"
            >
              Yes, reset everything
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-full border-2 border-slate-300 bg-white px-5 py-2 font-bold text-slate-700"
              autoFocus
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-sm text-rose-900">Start over from level 0. Completed articles become available again.</p>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setConfirming(true)}
            className="rounded-full border-2 border-rose-700 px-5 py-2 font-bold text-rose-700 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Reset progress…
          </button>
        </>
      )}
    </section>
  );
}
