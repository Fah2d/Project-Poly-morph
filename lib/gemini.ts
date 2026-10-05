import "server-only";
import { z } from "zod";

export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const MAX_JSON_RETRIES = 2;
const TIMEOUT_MS = 45_000;
/** Backoff before each retry of a transient 500/503 from Gemini. */
const OVERLOAD_RETRY_DELAYS_MS = [1_000, 3_000];

export type GeminiErrorCode =
  | "missing_key"
  | "invalid_key"
  | "rate_limited"
  | "busy"
  | "invalid_json"
  | "blocked"
  | "api_error";

export class GeminiError extends Error {
  readonly code: GeminiErrorCode;
  readonly retryAfterSec?: number;

  constructor(code: GeminiErrorCode, message: string, retryAfterSec?: number) {
    super(message);
    this.name = "GeminiError";
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

interface GenerateJsonOptions<T> {
  prompt: string;
  schema: z.ZodType<T>;
  system?: string;
  temperature?: number;
}

interface GeminiResponse {
  candidates?: {
    content?: { parts?: { text?: string }[] };
    finishReason?: string;
    groundingMetadata?: { groundingChunks?: { web?: { uri?: string; title?: string } }[] };
  }[];
  promptFeedback?: { blockReason?: string };
}

function getKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new GeminiError(
      "missing_key",
      "GEMINI_API_KEY is not set. Add it to .env.local and restart the dev server.",
    );
  }
  return key;
}

/** Zod schema -> JSON Schema accepted by Gemini's responseJsonSchema. */
function toGeminiSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

/** Reads the retry delay (e.g. "17s") from a Google API error body. */
function parseRetryAfter(body: unknown): number | undefined {
  const details = (body as { error?: { details?: { retryDelay?: string }[] } })?.error?.details;
  const delay = details?.find((d) => d.retryDelay)?.retryDelay;
  const secs = delay ? Number.parseFloat(delay) : NaN;
  return Number.isFinite(secs) ? Math.ceil(secs) : undefined;
}

async function callGemini(body: unknown): Promise<GeminiResponse> {
  let res: Response;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": getKey() },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      if (err instanceof GeminiError) throw err;
      throw new GeminiError("api_error", `Could not reach Gemini: ${(err as Error).message}`);
    }
    const overloaded = res.status === 500 || res.status === 503;
    if (!overloaded || attempt >= OVERLOAD_RETRY_DELAYS_MS.length) break;
    await res.body?.cancel();
    await new Promise((r) => setTimeout(r, OVERLOAD_RETRY_DELAYS_MS[attempt]));
  }

  const json: unknown = await res.json().catch(() => null);
  if (res.ok) return json as GeminiResponse;

  const apiMessage = (json as { error?: { message?: string } })?.error?.message ?? res.statusText;
  if (res.status === 429) {
    const retryAfterSec = parseRetryAfter(json);
    const message =
      retryAfterSec && retryAfterSec > 3600
        ? `Gemini daily free-tier limit reached. It resets in about ${Math.ceil(retryAfterSec / 3600)} hours.`
        : "You've hit the Gemini free-tier limit for now. Come back in a minute and try again.";
    throw new GeminiError("rate_limited", message, retryAfterSec);
  }
  if (res.status === 500 || res.status === 503) {
    throw new GeminiError("busy", "Gemini is busy, try again in a moment.");
  }
  if (res.status === 400 && /API key not valid/i.test(apiMessage)) {
    throw new GeminiError("invalid_key", "GEMINI_API_KEY is invalid. Check the key in .env.local.");
  }
  if (res.status === 403) {
    throw new GeminiError("invalid_key", `Gemini rejected the API key: ${apiMessage}`);
  }
  throw new GeminiError("api_error", `Gemini error ${res.status}: ${apiMessage}`);
}

function extractText(data: GeminiResponse): string {
  if (data.promptFeedback?.blockReason) {
    throw new GeminiError("blocked", `Gemini blocked the prompt (${data.promptFeedback.blockReason}).`);
  }
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
  if (!text) {
    const reason = data.candidates?.[0]?.finishReason ?? "no candidates";
    throw new GeminiError("blocked", `Gemini returned no text (${reason}).`);
  }
  return text;
}

/**
 * Calls Gemini in JSON mode and validates the result against `schema`.
 * Retries up to 2 times when the output is not valid JSON or fails validation.
 */
export async function generateJson<T>(opts: GenerateJsonOptions<T>): Promise<T> {
  const body = {
    ...(opts.system && { systemInstruction: { parts: [{ text: opts.system }] } }),
    contents: [{ role: "user", parts: [{ text: opts.prompt }] }],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: toGeminiSchema(opts.schema),
      ...(opts.temperature !== undefined && { temperature: opts.temperature }),
    },
  };

  let lastProblem = "";
  for (let attempt = 0; attempt <= MAX_JSON_RETRIES; attempt++) {
    const text = extractText(await callGemini(body));
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      lastProblem = "response was not parseable JSON";
      continue;
    }
    const result = opts.schema.safeParse(parsed);
    if (result.success) return result.data;
    lastProblem = z.prettifyError(result.error);
  }
  throw new GeminiError(
    "invalid_json",
    `Gemini returned invalid JSON after ${MAX_JSON_RETRIES + 1} attempts: ${lastProblem}`,
  );
}

export interface GroundedResult {
  text: string;
  /** Web pages Gemini cited; `uri` is usually a Google redirect to the real page. */
  sources: { uri: string; title: string }[];
}

/**
 * Calls Gemini with the Google Search grounding tool. Grounding cannot be combined
 * with JSON schema mode, so the caller parses `text` itself (see `parseJsonFromText`).
 */
export async function generateGrounded(prompt: string): Promise<GroundedResult> {
  const data = await callGemini({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    tools: [{ google_search: {} }],
  });
  const text = extractText(data);
  const chunks = data.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const sources = chunks.flatMap((c) => (c.web?.uri ? [{ uri: c.web.uri, title: c.web.title ?? "" }] : []));
  return { text, sources };
}

/** Finds the first JSON value in free text (optionally inside a ```json fence) and validates it. */
export function parseJsonFromText<T>(text: string, schema: z.ZodType<T>): T | null {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1];
  const body = fenced ?? text;
  const start = body.search(/[[{]/);
  const end = Math.max(body.lastIndexOf("]"), body.lastIndexOf("}"));
  if (start < 0 || end < start) return null;
  try {
    const result = schema.safeParse(JSON.parse(body.slice(start, end + 1)));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

const STATUS_BY_CODE: Record<GeminiErrorCode, number> = {
  missing_key: 500,
  invalid_key: 500,
  rate_limited: 429,
  busy: 503,
  invalid_json: 502,
  blocked: 502,
  api_error: 502,
};

/** Converts any error into a JSON error Response for route handlers. */
export function geminiErrorResponse(err: unknown): Response {
  if (err instanceof GeminiError) {
    const headers: HeadersInit = err.retryAfterSec ? { "Retry-After": String(err.retryAfterSec) } : {};
    return Response.json(
      { error: { code: err.code, message: err.message, retryAfterSec: err.retryAfterSec } },
      { status: STATUS_BY_CODE[err.code], headers },
    );
  }
  console.error(err);
  return Response.json(
    { error: { code: "internal", message: "Something went wrong on the server." } },
    { status: 500 },
  );
}
