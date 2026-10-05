interface Props {
  xp: number;
  maxXp: number;
  color: string;
  label: string;
}

/** Animated bar showing XP earned out of the step's maximum. */
export default function XpGain({ xp, maxXp, color, label }: Props) {
  return (
    <div className="space-y-2">
      <div
        className="h-4 overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={maxXp}
        aria-valuenow={xp}
      >
        <div className="h-full animate-fill rounded-full" style={{ width: `${(xp / maxXp) * 100}%`, backgroundColor: color }} />
      </div>
      <p className="text-xl font-black" style={{ color }}>
        +{xp} XP <span className="text-sm font-bold text-slate-500">/ {maxXp}</span>
      </p>
    </div>
  );
}
