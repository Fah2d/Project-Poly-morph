import { z } from "zod";
import { geminiErrorResponse } from "@/lib/gemini";
import { ResourceNotFoundError } from "@/lib/articleExcerpt";
import { getQuiz } from "@/lib/quiz";

const BodySchema = z.object({ resourceId: z.string().regex(/^[0-9a-f]{12}$/) });

export async function POST(request: Request) {
  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: { code: "bad_request", message: "Expected { resourceId }." } }, { status: 400 });
  }
  try {
    return Response.json({ quiz: await getQuiz(body.data.resourceId) });
  } catch (err) {
    if (err instanceof ResourceNotFoundError) {
      return Response.json({ error: { code: err.code, message: err.message } }, { status: 404 });
    }
    return geminiErrorResponse(err);
  }
}
