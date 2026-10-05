import type { CSSProperties } from "react";

export interface ConfettiPiece {
  id: number;
  left: number; // vw
  drift: number; // vw, sideways travel while falling
  delay: number; // ms
  duration: number; // ms
  color: string;
  size: number; // px
  round: boolean;
}

const PALETTE = ["#f59e0b", "#facc15", "#ec4899", "#22c55e", "#3b82f6"];

/** Random pieces for one burst. Call from an event handler, not during render. */
export function makeConfetti(count: number, accent: string): ConfettiPiece[] {
  return Array.from({ length: count }, (_, id) => ({
    id,
    left: Math.random() * 100,
    drift: (Math.random() - 0.5) * 30,
    delay: Math.random() * 300,
    duration: 1800 + Math.random() * 1400,
    color: Math.random() < 0.35 ? accent : PALETTE[Math.floor(Math.random() * PALETTE.length)],
    size: 6 + Math.random() * 6,
    round: Math.random() < 0.3,
  }));
}

export default function Confetti({ pieces }: { pieces: ConfettiPiece[] }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 block animate-confetti"
          style={
            {
              left: `${p.left}vw`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.45,
              borderRadius: p.round ? "9999px" : "2px",
              backgroundColor: p.color,
              animationDelay: `${p.delay}ms`,
              animationDuration: `${p.duration}ms`,
              "--drift": `${p.drift}vw`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
