import type { LessonStep } from "@/portals/student/learning/types";

/**
 * Marking an exercise.
 *
 * Kept apart from the screen that renders it: this is the only thing standing
 * between a learner and a lesson they have not earned, so it is plain functions
 * over plain data with no React anywhere near them.
 */

/** The answer being built for the step on screen. */
export type Draft =
  | number
  | boolean
  | string[]
  | (string | null)[]
  | Record<number, number>
  | null;

/** Is there enough of an answer to mark? */
export function isReady(step: LessonStep, draft: Draft): boolean {
  switch (step.kind) {
    case "choice":
      return typeof draft === "number";
    case "trueFalse":
      return typeof draft === "boolean";
    case "order":
      return Array.isArray(draft) && draft.length === step.words.length;
    case "blanks":
      return (
        Array.isArray(draft) &&
        draft.length === step.answers.length &&
        draft.every((value) => value !== null)
      );
    case "match":
      return isPairing(draft) && Object.keys(draft).length === step.pairs.length;
    default:
      // Teaching steps are never marked.
      return true;
  }
}

export function isCorrect(step: LessonStep, draft: Draft): boolean {
  switch (step.kind) {
    case "choice":
      return draft === step.answer;
    case "trueFalse":
      return draft === step.answer;
    case "order":
      /* Joined rather than compared element by element so a sentence that
         repeats a word still marks correctly - the tiles are interchangeable,
         the reading is what is being judged. */
      return Array.isArray(draft) && draft.join(" ") === step.words.join(" ");
    case "blanks":
      return (
        Array.isArray(draft) &&
        step.answers.every((answer, i) => draft[i] === answer)
      );
    case "match":
      // Each left item must be paired with the right item of the same index.
      return isPairing(draft) && step.pairs.every((_, i) => draft[i] === i);
    default:
      return true;
  }
}

/** What the answer should have been, for the panel's second line. */
export function correctionOf(step: LessonStep): string | undefined {
  switch (step.kind) {
    case "choice":
      return step.options[step.answer];
    case "trueFalse":
      return step.answer ? "صحيح" : "خطأ";
    case "order":
      return step.words.join(" ");
    case "blanks":
      return step.explanation;
    case "match":
      return step.pairs.map((pair) => `${pair.left} : ${pair.right}`).join(" · ");
    default:
      return undefined;
  }
}

function isPairing(draft: Draft): draft is Record<number, number> {
  return draft !== null && typeof draft === "object" && !Array.isArray(draft);
}
