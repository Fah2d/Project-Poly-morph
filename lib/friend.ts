import "server-only";
import { requireResource } from "./articleExcerpt";
import { countWords } from "./extract";
import { generateJson } from "./gemini";
import { GRADER_SYSTEM, GradeSchema } from "./grading";
import type { Grade } from "./types";

export const MAX_FRIEND_CHARS = 3000;
/** Below this many words in total, the entry is graded 0 without spending a Gemini call. */
const MIN_GRADABLE_WORDS = 5;

/**
 * Grades the "tell a friend" step on clarity and effort only;
 * nobody can verify the conversation happened.
 */
export async function gradeFriend(resourceId: string, toldFriend: string, reaction: string): Promise<Grade> {
  const { resource } = requireResource(resourceId);
  if (countWords(toldFriend) + countWords(reaction) < MIN_GRADABLE_WORDS) {
    return {
      score: 0,
      feedback:
        "There isn't enough here to grade yet. Next time, write down how you explained the idea and how your friend responded.",
    };
  }

  return generateJson({
    schema: GradeSchema,
    temperature: 0.2,
    system: GRADER_SYSTEM,
    prompt:
      `The learner read an article and then explained it to a friend. They wrote down (a) what they told the friend ` +
      `and (b) how the friend reacted. You cannot verify the conversation, so do not judge whether it happened. ` +
      `Grade only the CLARITY of the explanation in (a) and the EFFORT shown across (a) and (b).\n\n` +
      `Scoring (integer 0-10):\n` +
      `- 0-2: empty, a few words, off-topic, or filler ("I told them about it", "they said cool").\n` +
      `- 3-4: low effort: a vague one-liner about the topic, no real explanation.\n` +
      `- 5-6: explains the main idea, but thin or muddled; reaction barely described.\n` +
      `- 7-8: clear explanation in plain words that a friend could follow, plus a real description of the reaction.\n` +
      `- 9-10: very clear and engaging (for example an analogy or example), and engages with the friend's reaction ` +
      `(their question, doubt, or follow-up).\n\n` +
      `feedback: 2-3 sentences, warm and encouraging, addressed to the learner as "you". ` +
      `Say what made the explanation clear (or not) and one concrete way to explain it even better.\n\n` +
      `Article title: ${resource.title}\nArticle summary: ${resource.summary}\n\n` +
      `<what_i_told_my_friend>\n${toldFriend}\n</what_i_told_my_friend>\n\n` +
      `<friends_reaction>\n${reaction}\n</friends_reaction>`,
  });
}
