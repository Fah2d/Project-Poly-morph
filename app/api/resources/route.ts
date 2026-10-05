import { z } from "zod";
import { getDomain } from "@/lib/domains";
import { geminiErrorResponse } from "@/lib/gemini";
import { getDailyResources, ResourceError } from "@/lib/resources";

const BodySchema = z.object({ domainId: z.string().min(1).max(64) });

export async function POST(request: Request) {
  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: { code: "bad_request", message: "Expected { domainId }." } }, { status: 400 });
  }
  const domain = getDomain(body.data.domainId);
  if (!domain) {
    return Response.json({ error: { code: "not_found", message: "Unknown domain." } }, { status: 404 });
  }

  try {
    return Response.json({ resources: await getDailyResources(domain) });
  } catch (err) {
    if (err instanceof ResourceError) {
      return Response.json({ error: { code: "no_resources", message: err.message } }, { status: 502 });
    }
    return geminiErrorResponse(err);
  }
}
