import DomainCard from "@/components/DomainCard";
import TodaysThree from "@/components/TodaysThree";
import { DOMAINS } from "@/lib/domains";

export default function Home() {
  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-black text-slate-900">Today&apos;s 3 ✨</h1>
        <p className="mb-4 text-slate-600">Fresh picks every day. Pick one and level up.</p>
        <TodaysThree />
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-black text-slate-900">Browse all domains</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {DOMAINS.map((d) => (
            <DomainCard key={d.id} domain={d} />
          ))}
        </div>
      </section>
    </div>
  );
}
