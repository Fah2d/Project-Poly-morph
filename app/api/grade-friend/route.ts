import { z } from "zod";
import { ResourceNotFoundError } from "@/lib/articleExcerpt";
import { gradeFriend, MAX_FRIEND_CHARS } from "@/lib/friend";
import { geminiErrorResponse } from "@/lib/gemini";

const BodySchema = z.object({
  resourceId: z.string().regex(/^[0-9a-f]{12}$/),
  toldFriend: z.string().max(MAX_FRIEND_CHARS),
  reaction: z.string().max(MAX_FRIEND_CHARS),
});

export async function POST(request: Request) {
  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json(
      { error: { code: "bad_request", message: `Expected { resourceId, toldFriend, reaction } (each max ${MAX_FRIEND_CHARS} characters).` } },
      { status: 400 },
    );
  }
  const { resourceId, toldFriend, reaction } = body.data;
  try {
    return Response.json({ grade: await gradeFriend(resourceId, toldFriend, reaction) });
  } catch (err) {
    if (err instanceof ResourceNotFoundError) {
      return Response.json({ error: { code: err.code, message: err.message } }, { status: 404 });
    }
    return geminiErrorResponse(err);
  }
}
