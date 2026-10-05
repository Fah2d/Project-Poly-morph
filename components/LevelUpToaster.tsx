"use client";

import { useEffect, useState } from "react";
import { getDomain } from "@/lib/domains";
import { subscribeLevelUps } from "@/lib/storage";
import type { LevelUp } from "@/lib/xp";
import Confetti, { makeConfetti, type ConfettiPiece } from "./Confetti";
import { OVERALL_COLOR } from "./HeaderXp";

const TOAST_MS = 6000;
const CONFETTI_MS = 3600;
const CONFETTI_PIECES = 90;

interface Toast extends LevelUp {
  key: number;
}

let nextKey = 0;

export default function LevelUpToaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(
    () =>
      subscribeLevelUps((ups) => {
        const added = ups.map((u) => ({ ...u, key: nextKey++ }));
        setToasts((t) => [...t, ...added]);
        const keys = new Set(added.map((a) => a.key));
        setTimeout(() => setToasts((t) => t.filter((x) => !keys.has(x.key))), TOAST_MS);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          const accent = (ups[0].domainId && getDomain(ups[0].domainId)?.color) || OVERALL_COLOR;
          setConfetti(makeConfetti(CONFETTI_PIECES, accent));
          setTimeout(() => setConfetti([]), CONFETTI_MS);
        }
      }),
    [],
  );

  return (
    <>
      {confetti.length > 0 && <Confetti pieces={confetti} />}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-16 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => {
          const domain = t.domainId ? getDomain(t.domainId) : undefined;
          return (
            <div
              key={t.key}
              role="status"
              className="pointer-events-auto flex animate-levelup items-center gap-3 rounded-2xl px-5 py-3 text-white shadow-xl"
              style={{ backgroundColor: domain?.color ?? OVERALL_COLOR }}
            >
              <span className="text-3xl" aria-hidden>
                {domain?.emoji ?? "⭐"}
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide">Level up!</p>
                <p className="text-lg font-black">
                  {domain ? domain.name : "Overall"} is now level {t.level}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setToasts((all) => all.filter((x) => x.key !== t.key))}
                className="ml-2 rounded-full px-2 text-xl font-black hover:bg-white/20"
                aria-label="Dismiss"
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
