import Link from "next/link";
import SessionFlow from "@/components/session/SessionFlow";
import { getDomain } from "@/lib/domains";
import { getStoredResource } from "@/lib/resourceStore";

export default async function SessionPage(props: PageProps<"/session/[resourceId]">) {
  const { resourceId } = await props.params;
  const stored = getStoredResource(resourceId);
  const domain = stored && getDomain(stored.resource.domainId);

  if (!stored || !domain) {
    return (
      <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <p className="text-4xl" aria-hidden>🔎</p>
        <h1 className="text-xl font-extrabold">This article isn&apos;t loaded anymore</h1>
        <p className="text-slate-700">
          Articles are kept on the server for the day. Pick one again from a domain page to start a session.
        </p>
        <Link href="/" className="inline-block rounded-full bg-violet-700 px-5 py-2 font-bold text-white hover:bg-violet-800">
          Back to domains
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href={`/domain/${domain.id}`} className="text-sm font-semibold text-violet-700 hover:underline">
        ← {domain.emoji} {domain.name}
      </Link>
      <SessionFlow resource={stored.resource} domain={domain} />
    </div>
  );
}
