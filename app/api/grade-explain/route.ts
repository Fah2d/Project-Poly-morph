import { z } from "zod";
import { ResourceNotFoundError } from "@/lib/articleExcerpt";
import { gradeExplain, MAX_ANSWER_CHARS } from "@/lib/explain";
import { geminiErrorResponse } from "@/lib/gemini";
import { GradeInputError } from "@/lib/grading";

const BodySchema = z.object({
  resourceId: z.string().regex(/^[0-9a-f]{12}$/),
  question: z.string().min(1).max(500),
  answer: z.string().max(MAX_ANSWER_CHARS),
});

export async function POST(request: Request) {
  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json(
      { error: { code: "bad_request", message: `Expected { resourceId, question, answer } (answer max ${MAX_ANSWER_CHARS} characters).` } },
      { status: 400 },
    );
  }
  const { resourceId, question, answer } = body.data;
  try {
    return Response.json({ grade: await gradeExplain(resourceId, question, answer) });
  } catch (err) {
    if (err instanceof ResourceNotFoundError) {
      return Response.json({ error: { code: err.code, message: err.message } }, { status: 404 });
    }
    if (err instanceof GradeInputError) {
      return Response.json({ error: { code: err.code, message: err.message } }, { status: 400 });
    }
    return geminiErrorResponse(err);
  }
}
