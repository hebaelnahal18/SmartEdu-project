/**
 * The local demo curriculum.
 *
 * **This is demo data.** The backend cannot be changed before the presentation,
 * so the Student Learning experience - the path, its subjects, their lessons,
 * their content, locking, completion and progress - runs off a local catalogue
 * and `localStorage` instead of `/api/StudentDashboard/learning-path`. Nothing
 * else in the student portal is affected: the dashboard, assignments, revision,
 * quizzes, leaderboard and messages all still talk to the real API.
 *
 * **There is no video anywhere in here, by design.** A lesson is a sequence of
 * teaching and practice steps - text, concept cards, and exercises taken from
 * the activity frames - and it is finished by working through them, not by
 * opening it.
 */

/* -------------------------------------------------------------------------
   Lesson steps
   ------------------------------------------------------------------------- */

/** A short piece of teaching: a heading, some prose, an example and a note. */
export interface ReadingStep {
  kind: "reading";
  title: string;
  paragraphs: string[];
  /** Rendered as the highlighted example block. */
  example?: string;
  /** Rendered as the "تذكر" note. */
  note?: string;
}

/** A concept card - a term, what it means, and an instance of it. */
export interface CardStep {
  kind: "card";
  term: string;
  meaning: string;
  example?: string;
}

/** Pick one of several answers (`2082:744`, "اختر الجملة المناسبة"). */
export interface ChoiceStep {
  kind: "choice";
  prompt: string;
  options: string[];
  /** Index into `options`. */
  answer: number;
  /** Shown in the feedback panel once answered. */
  explanation?: string;
}

/** A statement to judge. The same chrome as `choice`, with two fixed answers. */
export interface TrueFalseStep {
  kind: "trueFalse";
  prompt: string;
  statement: string;
  answer: boolean;
  explanation?: string;
}

/**
 * Put the words in order (`2070:1468`, "رتب الجملة التالية :").
 *
 * `words` is the sentence as it should read; `shuffled` is the order the tiles
 * are offered in, taken from the frame rather than randomised, so the exercise
 * is the same one every time it is demonstrated.
 */
export interface OrderStep {
  kind: "order";
  prompt: string;
  words: string[];
  shuffled: string[];
  explanation?: string;
}

/**
 * Fill the gaps (`1913:1271`, "اكمل حرف المد المناسب للكلمة").
 *
 * `template` carries `{0}`, `{1}` … where the blanks go. `answers` is what each
 * one takes, and `tiles` is the bank of letters offered - the frame's own two
 * rows of seven.
 */
export interface BlanksStep {
  kind: "blanks";
  prompt: string;
  template: string;
  answers: string[];
  tiles: string[];
  explanation?: string;
}

/**
 * Pair each item on one side with its match on the other (`1913:1250`).
 *
 * The frame pairs words with photographs. The photographs are not exported
 * assets and inventing stand-ins would be inventing content, so the right-hand
 * side carries the word's meaning as text. The interaction is the frame's:
 * tap one side, tap the other, a matched pair locks in.
 */
export interface MatchStep {
  kind: "match";
  prompt: string;
  pairs: { left: string; right: string }[];
}

export type LessonStep =
  | ReadingStep
  | CardStep
  | ChoiceStep
  | TrueFalseStep
  | OrderStep
  | BlanksStep
  | MatchStep;

/** The steps a learner is scored on. Teaching steps are not graded. */
export type ExerciseStep =
  | ChoiceStep
  | TrueFalseStep
  | OrderStep
  | BlanksStep
  | MatchStep;

export function isExercise(step: LessonStep): step is ExerciseStep {
  return step.kind !== "reading" && step.kind !== "card";
}

/* -------------------------------------------------------------------------
   Catalogue
   ------------------------------------------------------------------------- */

export interface DemoLesson {
  /** Stable and unique across the whole catalogue - `subjectId * 100 + n`. */
  id: number;
  title: string;
  /** Becomes `overview` on the lesson detail. */
  description: string;
  chapterNumber: number;
  lessonNumber: number;
  durationMinutes: number;
  /** Teaching and practice, in the order they are worked through. */
  steps: LessonStep[];
}

/** One subject on the path. Every subject owns its own lessons. */
export interface DemoSubject {
  id: number;
  name: string;
  /** Position on the path; also the order the six peaks are drawn in. */
  order: number;
  lessons: DemoLesson[];
}

/**
 * What is persisted.
 *
 * Only the completions. Locking, the current lesson, per-subject progress and
 * the overall percentage are all *derived* from this set against the catalogue,
 * so there is exactly one fact to keep consistent - storing the derived values
 * too is how a saved percentage ends up disagreeing with the lessons it is
 * supposed to count.
 */
export interface LearningState {
  /** Bumped when the shape changes; an older payload is discarded. */
  version: number;
  completedLessonIds: number[];
}
