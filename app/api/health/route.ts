import { z } from "zod";
import { GEMINI_MODEL, generateJson, geminiErrorResponse } from "@/lib/gemini";

const HealthSchema = z.object({
  ok: z.boolean(),
  message: z.string().min(1).max(200),
});

export async function GET() {
  try {
    const reply = await generateJson({
      prompt: 'Health check. Respond with ok=true and a short cheerful greeting (max 6 words) in "message".',
      schema: HealthSchema,
    });
    return Response.json({ status: "ok", model: GEMINI_MODEL, reply });
  } catch (err) {
    return geminiErrorResponse(err);
  }
}
