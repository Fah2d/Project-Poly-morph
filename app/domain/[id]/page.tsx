import Link from "next/link";
import { notFound } from "next/navigation";
import ResourceList from "@/components/ResourceList";
import { DOMAINS, getDomain } from "@/lib/domains";

export function generateStaticParams() {
  return DOMAINS.map((d) => ({ id: d.id }));
}

export default async function DomainPage(props: PageProps<"/domain/[id]">) {
  const { id } = await props.params;
  const domain = getDomain(id);
  if (!domain) notFound();

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm font-semibold text-violet-700 hover:underline">
        ← All domains
      </Link>
      <div
        style={{ backgroundColor: domain.color }}
        className="flex items-center gap-4 rounded-2xl p-6 text-white shadow-md"
      >
        <span aria-hidden className="text-5xl">{domain.emoji}</span>
        <h1 className="text-3xl font-black">{domain.name}</h1>
      </div>
      <ResourceList key={domain.id} domainId={domain.id} />
    </div>
  );
}
