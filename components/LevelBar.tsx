import type { LevelInfo } from "@/lib/xp";

interface Props {
  info: LevelInfo;
  color: string;
  label: string;
  size?: "sm" | "lg";
}

/** Level badge + progress bar toward the next level. */
export default function LevelBar({ info, color, label, size = "lg" }: Props) {
  const small = size === "sm";
  return (
    <div className={`flex items-center ${small ? "gap-2" : "gap-3"}`}>
      <span
        className={`shrink-0 rounded-full font-black text-white ${small ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm"}`}
        style={{ backgroundColor: color }}
      >
        Lv {info.level}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div
          className={`overflow-hidden rounded-full bg-slate-200 ${small ? "h-2" : "h-3"}`}
          role="progressbar"
          aria-label={`${label}: level ${info.level}, ${info.xpIntoLevel} of ${info.xpForNext} XP to level ${info.level + 1}`}
          aria-valuemin={0}
          aria-valuemax={info.xpForNext}
          aria-valuenow={info.xpIntoLevel}
        >
          <div
            className="h-full animate-fill rounded-full transition-[width] duration-700 ease-out"
            style={{ width: `${info.progress * 100}%`, backgroundColor: color }}
          />
        </div>
        {!small && (
          <p className="text-xs font-semibold text-slate-500">
            {info.xpIntoLevel} / {info.xpForNext} XP to level {info.level + 1}
          </p>
        )}
      </div>
    </div>
  );
}
