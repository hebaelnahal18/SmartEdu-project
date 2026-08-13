import {
  DEMO_LESSONS,
  DEMO_SEED_COMPLETED,
} from "@/portals/student/learning/catalog";
import type { LearningState } from "@/portals/student/learning/types";

/**
 * Where the demo's learning progress lives.
 *
 * One namespaced key holding one fact - which lessons are finished. Everything
 * the UI shows about locking and progress is derived from it against the
 * catalogue, so there is nothing here that can drift out of step with anything
 * else there.
 */
export const LEARNING_STORAGE_KEY = "smartedu.student.learning";

/** Bumped when `LearningState` changes shape; older payloads are discarded. */
const VERSION = 1;

/**
 * Fallback when `localStorage` throws.
 *
 * Private browsing and hardened settings make even reading it throw. The demo
 * then runs from memory for the session rather than taking the page down - the
 * flow still works end to end, it just does not survive a refresh.
 */
let memory: LearningState | null = null;

function readRaw(): string | null {
  try {
    return localStorage.getItem(LEARNING_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeRaw(state: LearningState): void {
  memory = state;
  try {
    localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Memory already holds it; this session simply will not survive a reload. */
  }
}

const seed = (): LearningState => ({
  version: VERSION,
  completedLessonIds: [...DEMO_SEED_COMPLETED],
});

/**
 * Keep only ids the catalogue still has.
 *
 * A stored id whose lesson was renumbered or removed would otherwise sit in the
 * set forever, counting towards a total it is no longer part of - which is how
 * a demo ends up reporting 26 of 25 lessons complete.
 */
function sanitise(ids: unknown): number[] {
  if (!Array.isArray(ids)) return [];
  const known = new Set(DEMO_LESSONS.map((lesson) => lesson.id));
  return [...new Set(ids)].filter(
    (id): id is number => typeof id === "number" && known.has(id),
  );
}

/**
 * The stored state, seeding on first run.
 *
 * Anything unparseable, from an older version, or not shaped like the state is
 * replaced with the seed rather than half-trusted.
 */
export function readLearningState(): LearningState {
  const raw = readRaw();

  if (raw === null) {
    // Nothing stored: either genuinely the first visit, or storage is blocked.
    const state = memory ?? seed();
    writeRaw(state);
    return state;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      (parsed as LearningState).version !== VERSION
    ) {
      const state = seed();
      writeRaw(state);
      return state;
    }

    const state: LearningState = {
      version: VERSION,
      completedLessonIds: sanitise((parsed as LearningState).completedLessonIds),
    };
    memory = state;
    return state;
  } catch {
    const state = seed();
    writeRaw(state);
    return state;
  }
}

/** Record one completion. Completing an already-finished lesson is a no-op. */
export function markLessonCompleted(lessonId: number): LearningState {
  const current = readLearningState();
  if (current.completedLessonIds.includes(lessonId)) return current;

  const next: LearningState = {
    version: VERSION,
    completedLessonIds: sanitise([...current.completedLessonIds, lessonId]),
  };
  writeRaw(next);
  return next;
}

/** Back to the state a fresh browser would have started in. */
export function resetLearningState(): LearningState {
  const state = seed();
  writeRaw(state);
  return state;
}
