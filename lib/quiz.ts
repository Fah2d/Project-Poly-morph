import "server-only";
import { generateJson } from "./gemini";
import { excerpt as articleExcerpt, requireResource } from "./articleExcerpt";
import { MIN_EVIDENCE_WORDS, QUIZ_LENGTH, quizSchema, shuffleOptions } from "./quizRules";
import { cachedQuiz } from "./resourceStore";
import type { Quiz } from "./types";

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
