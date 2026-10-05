"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-900">
      <p className="text-4xl" aria-hidden>😵</p>
      <h1 className="text-xl font-extrabold">Something broke on this page</h1>
      <p>It&apos;s not you. Try again, or head back home; your XP is saved.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="rounded-full bg-rose-700 px-5 py-2 font-bold text-white hover:bg-rose-800">
          Try again
        </button>
        <Link href="/" className="rounded-full border-2 border-rose-300 bg-white px-5 py-2 font-bold">
          Home
        </Link>
      </div>
    </div>
  );
}
