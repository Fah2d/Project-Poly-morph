import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { generateJson } from "./gemini";
import { excerpt as articleExcerpt, requireResource } from "./articleExcerpt";
import { cachedQuiz } from "./resourceStore";
import type { Question, Quiz } from "./types";

export const QUIZ_LENGTH = 5;
const MIN_EVIDENCE_WORDS = 4;

/** Lowercase letters/digits only, single-spaced, for loose verbatim matching. */
function normalize(text: string): string {
  return text.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

/** Schema that also rejects questions whose evidence is not quoted from the article. */
function quizSchema(articleText: string) {
  const article = normalize(articleText);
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
            if (quote.split(" ").length < MIN_EVIDENCE_WORDS || !article.includes(quote)) {
              ctx.addIssue({ code: "custom", message: `evidence is not a verbatim quote from the article: "${q.evidence}"` });
            }
          }),
      )
      .length(QUIZ_LENGTH),
  });
}

/**
 * Gemini tends to put the right answer first, so options are shuffled
 * deterministically per question (stable across refreshes).
 */
function shuffleOptions(q: z.infer<ReturnType<typeof quizSchema>>["questions"][number]): Question {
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

async function buildQuiz(resourceId: string, title: string, text: string): Promise<Quiz> {
  const excerpt = articleExcerpt(text);
  const { questions } = await generateJson({
    schema: quizSchema(excerpt),
    temperature: 0.4,
    system:
      "You write fair reading-comprehension quizzes. Every question must be answerable using only the article text " +
      "provided, never outside knowledge. Write in plain English for a curious beginner.",
    prompt:
      `Write ${QUIZ_LENGTH} multiple-choice questions about the article below.\n` +
      `Rules:\n` +
      `- Cover different parts of the article, focusing on its key ideas rather than trivia like dates or exact numbers.\n` +
      `- Exactly 4 options each; one is clearly correct according to the article; the 3 others are plausible but wrong.\n` +
      `- correctIndex is the 0-based index of the correct option.\n` +
      `- explanation: one sentence saying why the answer is correct, based on the article.\n` +
      `- evidence: copy one sentence or phrase (at least ${MIN_EVIDENCE_WORDS} words) word for word from the article that supports the answer.\n\n` +
      `Title: ${title}\n\nArticle:\n${excerpt}`,
  });
  return { resourceId, questions: questions.map(shuffleOptions) };
}

/** Five MCQs for a resource fetched earlier today; cached per resource. */
export function getQuiz(resourceId: string): Promise<Quiz> {
  const { resource, text } = requireResource(resourceId);
  return cachedQuiz(resourceId, () => buildQuiz(resourceId, resource.title, text));
}
