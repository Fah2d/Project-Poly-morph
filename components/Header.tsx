import Link from "next/link";
import HeaderXp from "./HeaderXp";

export default function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="shrink-0 text-xl font-black tracking-tight text-violet-700">
          📚 LevelRead
        </Link>
        <HeaderXp />
      </div>
    </header>
  );
}
