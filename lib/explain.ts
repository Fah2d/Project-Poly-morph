import "server-only";
import { z } from "zod";
import { excerpt, requireResource } from "./articleExcerpt";
import { countWords } from "./extract";
import { generateJson } from "./gemini";
import { GRADER_SYSTEM, GradeInputError, GradeSchema } from "./grading";
import { cachedExplainQuestion, peekExplainQuestion } from "./resourceStore";
import type { Grade } from "./types";

export const MIN_ANSWER_WORDS = 20;
export const MAX_ANSWER_CHARS = 4000;

const QuestionSchema = z.object({ question: z.string().min(15).max(300) });

/** One open-ended question that tests understanding of the article; cached per resource. */
export function getExplainQuestion(resourceId: string): Promise<string> {
  const { resource, text } = requireResource(resourceId);
  return cachedExplainQuestion(resourceId, async () => {
    const { question } = await generateJson({
      schema: QuestionSchema,
      temperature: 0.7,
      prompt:
        `Ask ONE open-ended question about the article below that tests real understanding, not recall. ` +
        `Target the article's central idea, not a side detail or technical edge case: a curious beginner ` +
        `who read the article once should be able to answer it well. ` +
        `Good questions ask the reader to explain why or how something works, connect two ideas, ` +
        `or apply the main idea to a new everyday situation. Avoid questions about names, dates, numbers, ` +
        `or yes/no answers. It must be answerable in a short paragraph using only the article. ` +
        `Address the reader as "you". One sentence, max 40 words.\n\n` +
        `Title: ${resource.title}\n\nArticle:\n${excerpt(text)}`,
    });
    return question;
  });
}

/**
 * Grades the reader's own-words answer 0-10 against the article.
 * If a question was generated for this resource, that one is used, not the client's copy.
 */
export async function gradeExplain(resourceId: string, clientQuestion: string, answer: string): Promise<Grade> {
  const { resource, text } = requireResource(resourceId);
  if (countWords(answer) < MIN_ANSWER_WORDS) {
    throw new GradeInputError(`Write at least ${MIN_ANSWER_WORDS} words in your own words.`);
  }
  const question = (await peekExplainQuestion(resourceId)?.catch(() => undefined)) ?? clientQuestion;

  return generateJson({
    schema: GradeSchema,
    temperature: 0.2,
    system: GRADER_SYSTEM,
    prompt:
      `Grade the learner's answer to the question, using only the article as the source of truth.\n\n` +
      `Scoring (integer 0-10):\n` +
      `- 0-2: off-topic, empty of content, just restates the question, or wrong.\n` +
      `- 3-4: vague or generic; could be written without reading the article.\n` +
      `- 5-6: partly right but misses or muddles a key idea from the article.\n` +
      `- 7-8: correct, covers the key ideas in the learner's own words.\n` +
      `- 9-10: correct, complete, precise, and connects ideas or gives a fitting example.\n` +
      `Copying sentences from the article instead of explaining caps the score at 5.\n\n` +
      `feedback: 2-3 sentences, warm and encouraging, addressed to the learner as "you". ` +
      `Say specifically what was good and what was missed, naming concrete ideas from the article.\n\n` +
      `Title: ${resource.title}\n\nQuestion: ${question}\n\n` +
      `<learner_answer>\n${answer}\n</learner_answer>\n\nArticle:\n${excerpt(text)}`,
  });
}
