import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <p className="text-4xl" aria-hidden>🧭</p>
      <h1 className="text-xl font-extrabold">This page doesn&apos;t exist</h1>
      <p className="text-slate-600">The link may be old or mistyped.</p>
      <Link href="/" className="inline-block rounded-full bg-violet-700 px-5 py-2 font-bold text-white hover:bg-violet-800">
        Back to domains
      </Link>
    </div>
  );
}
