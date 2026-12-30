// Validation and shuffling rules for generated quizzes.
// No "server-only" import so the unit tests can load it; only lib/quiz.ts uses it.
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Question } from "./types";

export const QUIZ_LENGTH = 5;
export const MIN_EVIDENCE_WORDS = 4;

/** Lowercase letters/digits only, single-spaced, for loose verbatim matching. */
export function normalize(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Schema that also rejects questions whose evidence is not quoted from the article. */
export function quizSchema(articleText: string) {
  // Padded with spaces so a quote must match whole words, not start or end mid-word.
  const article = ` ${normalize(articleText)} `;
  return z.object({
    questions: z
      .array(
        z
          .object({
            question: z.string().min(10).max(300),
            options: z.array(z.string().min(1).max(160)).length(4),
            correctIndex: z.number().int().min(0).max(3),
            explanation: z.string().min(10).max(240),
            evidence: z.string().min(10).max(400),
          })
          .superRefine((q, ctx) => {
            if (new Set(q.options.map(normalize)).size !== 4) {
              ctx.addIssue({ code: "custom", message: "options must be distinct" });
            }
            const quote = normalize(q.evidence);
            if (quote.split(" ").length < MIN_EVIDENCE_WORDS || !article.includes(` ${quote} `)) {
              ctx.addIssue({ code: "custom", message: `evidence is not a verbatim quote from the article: "${q.evidence}"` });
            }
          }),
      )
      .length(QUIZ_LENGTH),
  });
}

export type RawQuestion = z.infer<ReturnType<typeof quizSchema>>["questions"][number];

/**
 * Gemini tends to put the right answer first, so options are shuffled
 * deterministically per question (stable across refreshes).
 */
export function shuffleOptions(q: RawQuestion): Question {
  const order = [0, 1, 2, 3]
    .map((i) => ({ i, key: createHash("sha1").update(`${q.question}|${i}`).digest("hex") }))
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((x) => x.i);
  return {
    question: q.question,
    options: order.map((i) => q.options[i]) as Question["options"],
    correctIndex: order.indexOf(q.correctIndex) as Question["correctIndex"],
    explanation: q.explanation,
    evidence: q.evidence,
  };
}
