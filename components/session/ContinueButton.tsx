import type { ReactNode } from "react";

interface Props {
  color: string;
  onClick: () => void;
  children: ReactNode;
}

export default function ContinueButton({ color, onClick, children }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full px-6 py-3 font-extrabold text-white shadow-md transition hover:-translate-y-0.5"
      style={{ backgroundColor: color }}
      autoFocus
    >
      {children}
    </button>
  );
}
