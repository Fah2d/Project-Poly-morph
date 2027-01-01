import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { rankByRelevance, relevanceScore, titleWords } from "./relevance.ts";

describe("titleWords", () => {
  test("keeps distinct lowercase words of 4+ letters, minus stopwords and punctuation", () => {
    assert.deepEqual(titleWords("What is the Dunning-Kruger effect? The EFFECT, explained"), [
      "dunning",
      "kruger",
      "effect",
      "explained",
    ]);
  });

  test("drops accents instead of splitting the word", () => {
    assert.deepEqual(titleWords("Schrödinger's cat"), ["schrodinger"]);
    assert.deepEqual(titleWords("Gödel's incompleteness theorems"), ["godel", "incompleteness", "theorems"]);
  });

  test("keeps non-Latin letters and digits", () => {
    assert.deepEqual(titleWords("Mesopotamia 3000 BCE"), ["mesopotamia", "3000"]);
    assert.deepEqual(titleWords("نظرية الألعاب"), ["نظرية", "الالعاب"]);
  });
});

describe("relevanceScore", () => {
  test("treats plural and singular as the same word", () => {
    for (const [title, target] of [
      ["Scientific theories", "theory"],
      ["Confirmation bias", "cognitive biases"],
      ["Stochastic processes", "random process"],
      ["Wormholes and white holes", "hole"],
      ["Chess matches", "match"],
      ["The Big Idea", "five big ideas"],
    ]) {
      assert.equal(relevanceScore(title, target), 1, `${title} vs ${target}`);
      assert.equal(relevanceScore(target, title), 1, `${target} vs ${title}`);
    }
  });

  test("matches accented and unaccented spellings", () => {
    assert.equal(relevanceScore("Schrödinger's cat", "Schrodinger cat thought experiment"), 1);
    assert.equal(relevanceScore("Kurt Godel", "Gödel's incompleteness"), 1);
  });

  test("counts each target word once", () => {
    assert.equal(relevanceScore("Memory, memories and more memory", "memory"), 1);
    assert.equal(relevanceScore("Inflation and the labor market", "inflation market labor"), 3);
  });

  test("is zero when no words are shared", () => {
    assert.equal(relevanceScore("Top 10 laptops of the year", "Roman Empire"), 0);
    assert.equal(relevanceScore("", "Roman Empire"), 0);
  });
});

describe("rankByRelevance", () => {
  const c = (title: string, id: string) => ({ title, id });

  test("drops off-topic candidates and puts the best match first", () => {
    const ranked = rankByRelevance(
      [c("Cooking with cast iron", "off"), c("Fermentation", "one"), c("Lactic acid fermentation in foods", "two")],
      "lactic acid fermentation",
    );
    assert.deepEqual(
      ranked.map((x) => x.id),
      ["two", "one"],
    );
  });

  test("keeps the input order for equal scores", () => {
    const ranked = rankByRelevance([c("Stoicism", "wiki"), c("Stoicism for beginners", "reddit"), c("On Stoicism", "hn")], "stoicism");
    assert.deepEqual(
      ranked.map((x) => x.id),
      ["wiki", "reddit", "hn"],
    );
  });
});
