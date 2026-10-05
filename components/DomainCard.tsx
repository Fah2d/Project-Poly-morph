import Link from "next/link";
import type { Domain } from "@/lib/types";

interface Props {
  domain: Domain;
  size?: "big" | "small";
}

export default function DomainCard({ domain, size = "small" }: Props) {
  const big = size === "big";
  return (
    <Link
      href={`/domain/${domain.id}`}
      style={{ backgroundColor: domain.color }}
      className={`group flex rounded-2xl text-white shadow-md transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
        big ? "flex-col gap-3 p-6 min-h-40" : "items-center gap-3 p-4"
      }`}
    >
      <span
        aria-hidden
        className={`transition group-hover:scale-110 ${big ? "text-5xl" : "text-3xl"}`}
      >
        {domain.emoji}
      </span>
      <span className={`font-extrabold leading-tight ${big ? "text-2xl" : "text-base"}`}>
        {domain.name}
      </span>
      {big && <span className="mt-auto text-sm font-semibold">Start learning →</span>}
    </Link>
  );
}
