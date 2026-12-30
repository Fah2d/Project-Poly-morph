import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { MIN_EVIDENCE_WORDS, normalize, QUIZ_LENGTH, quizSchema, shuffleOptions, type RawQuestion } from "./quizRules.ts";

const ARTICLE =
  "Photosynthesis is the process plants use to turn light into chemical energy. " +
  "It happens mostly in the leaves, inside tiny structures called chloroplasts. " +
  "Chlorophyll absorbs red and blue light and reflects green, which is why leaves look green. " +
  "The process releases oxygen as a by-product, which animals then breathe.";

function question(overrides: Partial<RawQuestion> = {}): RawQuestion {
  return {
    question: "Where in a plant does photosynthesis mostly happen?",
    options: ["In the roots", "In the leaves", "In the flowers", "In the seeds"],
    correctIndex: 1,
    explanation: "The article says it happens mostly in the leaves.",
    evidence: "It happens mostly in the leaves",
    ...overrides,
  };
}

const quizOf = (...qs: RawQuestion[]) => ({ questions: qs });
const fiveOf = (q: RawQuestion) => quizOf(...Array.from({ length: QUIZ_LENGTH }, () => q));
const issues = (data: unknown) => {
  const result = quizSchema(ARTICLE).safeParse(data);
  return result.success ? [] : result.error.issues.map((i) => i.message);
};

describe("normalize", () => {
  test("lowercases, drops punctuation, and collapses whitespace", () => {
    assert.equal(normalize("  Hello,   WORLD!\n It's  fine. "), "hello world it s fine");
  });

  test("treats accented and plain letters the same way on both sides", () => {
    assert.equal(normalize("Café"), normalize("Cafe\u0301"));
  });
});

describe("quizSchema", () => {
  test("accepts a quiz whose evidence is quoted from the article", () => {
    assert.deepEqual(issues(fiveOf(question())), []);
  });

  test("accepts evidence that differs only in case, punctuation, or spacing", () => {
    const loose = question({ evidence: "  chlorophyll ABSORBS red -- and blue light" });
    assert.deepEqual(issues(fiveOf(loose)), []);
  });

  test(`requires exactly ${QUIZ_LENGTH} questions`, () => {
    assert.notDeepEqual(issues(quizOf(question(), question())), []);
    assert.notDeepEqual(issues(fiveOf(question()).questions.concat(question())), []);
  });

  test("rejects evidence that is not in the article", () => {
    const made_up = question({ evidence: "Photosynthesis mostly happens in the roots" });
    assert.match(issues(fiveOf(made_up)).join("\n"), /not a verbatim quote/);
  });

  test(`rejects evidence shorter than ${MIN_EVIDENCE_WORDS} words`, () => {
    const short = question({ evidence: "chloroplasts!!!!!!" });
    assert.match(issues(fiveOf(short)).join("\n"), /not a verbatim quote/);
  });

  test("rejects evidence that starts or ends mid-word", () => {
    // "otosynthesis is the process" and "the process plan" are substrings, but not whole words.
    assert.match(issues(fiveOf(question({ evidence: "otosynthesis is the process" }))).join("\n"), /not a verbatim quote/);
    assert.match(issues(fiveOf(question({ evidence: "is the process plan" }))).join("\n"), /not a verbatim quote/);
  });

  test("accepts evidence at the very start and end of the article", () => {
    assert.deepEqual(issues(fiveOf(question({ evidence: "Photosynthesis is the process" }))), []);
    assert.deepEqual(issues(fiveOf(question({ evidence: "which animals then breathe." }))), []);
  });

  test("rejects options that are the same after normalizing", () => {
    const dupes = question({ options: ["In the leaves", "in the leaves.", "In the roots", "In the seeds"] });
    assert.match(issues(fiveOf(dupes)).join("\n"), /options must be distinct/);
  });

  test("rejects anything other than 4 options and an index of 0-3", () => {
    assert.notDeepEqual(issues(fiveOf(question({ options: ["A one", "B two", "C three"] }))), []);
    assert.notDeepEqual(issues(fiveOf(question({ correctIndex: 4 }))), []);
    assert.notDeepEqual(issues(fiveOf(question({ correctIndex: 1.5 }))), []);
  });
});

describe("shuffleOptions", () => {
  const raw = question();

  test("keeps the same options, and correctIndex still points at the right answer", () => {
    for (const correctIndex of [0, 1, 2, 3]) {
      const shuffled = shuffleOptions({ ...raw, correctIndex });
      assert.deepEqual([...shuffled.options].sort(), [...raw.options].sort());
      assert.equal(shuffled.options[shuffled.correctIndex], raw.options[correctIndex]);
    }
  });

  test("is deterministic for the same question", () => {
    assert.deepEqual(shuffleOptions(raw), shuffleOptions(raw));
  });

  test("keeps the question text, explanation, and evidence", () => {
    const { question: q, explanation, evidence } = shuffleOptions(raw);
    assert.deepEqual({ q, explanation, evidence }, { q: raw.question, explanation: raw.explanation, evidence: raw.evidence });
  });

  test("does not always leave the right answer first", () => {
    const firsts = new Set(
      Array.from({ length: 20 }, (_, n) => shuffleOptions({ ...raw, question: `Question number ${n}?`, correctIndex: 0 }).correctIndex),
    );
    assert.ok(firsts.size > 1, "the correct answer should move across questions");
  });
});
