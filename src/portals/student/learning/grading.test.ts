import { describe, expect, it } from "vitest";
import { correctionOf, isCorrect, isReady } from "./grading";
import type { LessonStep } from "./types";

/**
 * Marking is the only thing standing between a learner and a lesson they have
 * not earned, so each exercise type is checked both ways: the right answer
 * passes, and the near-misses do not.
 */

const choice: LessonStep = {
  kind: "choice",
  prompt: "س",
  options: ["أ", "ب", "ج"],
  answer: 1,
};

const trueFalse: LessonStep = {
  kind: "trueFalse",
  prompt: "صحيح أم خطأ ؟",
  statement: "ع",
  answer: true,
};

const order: LessonStep = {
  kind: "order",
  prompt: "رتب الجملة التالية :",
  words: ["شاهدت", "حوض", "الاسماك", "مع", "عمي"],
  shuffled: ["شاهدت", "عمي", "الاسماك", "مع", "حوض"],
};

const blanks: LessonStep = {
  kind: "blanks",
  prompt: "اكمل",
  template: "خضر{0}وات ولح{1}م",
  answers: ["ا", "و"],
  tiles: ["ا", "و", "ي", "ن"],
};

const matching: LessonStep = {
  kind: "match",
  prompt: "طابق",
  pairs: [
    { left: "أبي", right: "والدي" },
    { left: "جدتي", right: "أم الأب" },
  ],
};

describe("isReady", () => {
  it("holds the action back until there is a full answer", () => {
    expect(isReady(choice, null)).toBe(false);
    expect(isReady(choice, 0)).toBe(true);

    expect(isReady(trueFalse, null)).toBe(false);
    // `false` is an answer, not an absent one.
    expect(isReady(trueFalse, false)).toBe(true);

    expect(isReady(order, ["شاهدت"])).toBe(false);
    expect(isReady(order, [...order.words])).toBe(true);

    expect(isReady(blanks, ["ا", null])).toBe(false);
    expect(isReady(blanks, ["ا", "و"])).toBe(true);

    expect(isReady(matching, { 0: 0 })).toBe(false);
    expect(isReady(matching, { 0: 0, 1: 1 })).toBe(true);
  });

  it("never blocks a teaching step", () => {
    const reading: LessonStep = { kind: "reading", title: "ع", paragraphs: [] };
    expect(isReady(reading, null)).toBe(true);
  });
});

describe("isCorrect", () => {
  it("marks a choice", () => {
    expect(isCorrect(choice, 1)).toBe(true);
    expect(isCorrect(choice, 0)).toBe(false);
    expect(isCorrect(choice, null)).toBe(false);
  });

  it("marks true/false, including a correct false", () => {
    expect(isCorrect(trueFalse, true)).toBe(true);
    expect(isCorrect(trueFalse, false)).toBe(false);
    expect(isCorrect({ ...trueFalse, answer: false }, false)).toBe(true);
  });

  it("marks a sentence only in the right order", () => {
    expect(isCorrect(order, [...order.words])).toBe(true);
    expect(isCorrect(order, [...order.shuffled])).toBe(false);
    // A prefix is not an answer.
    expect(isCorrect(order, order.words.slice(0, 4))).toBe(false);
  });

  it("marks the gaps position by position", () => {
    expect(isCorrect(blanks, ["ا", "و"])).toBe(true);
    // The right letters in the wrong gaps is wrong.
    expect(isCorrect(blanks, ["و", "ا"])).toBe(false);
    expect(isCorrect(blanks, ["ا", null])).toBe(false);
  });

  it("marks a pairing only when every pair is right", () => {
    expect(isCorrect(matching, { 0: 0, 1: 1 })).toBe(true);
    expect(isCorrect(matching, { 0: 1, 1: 0 })).toBe(false);
    expect(isCorrect(matching, { 0: 0 })).toBe(false);
  });
});

describe("correctionOf", () => {
  it("names what the answer should have been", () => {
    expect(correctionOf(choice)).toBe("ب");
    expect(correctionOf(trueFalse)).toBe("صحيح");
    expect(correctionOf(order)).toBe("شاهدت حوض الاسماك مع عمي");
    expect(correctionOf(matching)).toContain("أبي : والدي");
  });
});
