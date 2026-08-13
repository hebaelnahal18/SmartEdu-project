import { beforeEach, describe, expect, it } from "vitest";
import { localLearningRepository } from "./repository";
import {
  LEARNING_STORAGE_KEY,
  resetLearningState,
} from "./storage";
import { DEMO_SUBJECTS, DEMO_TOTAL_LESSONS } from "./catalog";
import { isExercise } from "./types";
import type { LearningPathNode } from "@/api/types/student";

/**
 * The demo's rules, pinned down.
 *
 * Three things carry the whole experience and all three are derived rather than
 * stored, so they are the ones worth testing: a lesson opens only when the one
 * before it *in the same subject* is finished, the subjects advance
 * independently of each other, and both progress figures are counted off the
 * completion set rather than kept alongside it.
 */

/** A `localStorage` good enough to persist between calls, for the node run. */
class MemoryStorage {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}

const storage = new MemoryStorage();
Object.defineProperty(globalThis, "localStorage", {
  value: storage,
  configurable: true,
});

const MATHS = DEMO_SUBJECTS[0];
const ARABIC = DEMO_SUBJECTS[1];

const path = async () => (await localLearningRepository.learningPath()).learningPath;
const of = (nodes: LearningPathNode[], subjectId: number) =>
  nodes.filter((node) => node.subjectId === subjectId);

beforeEach(() => {
  storage.clear();
  resetLearningState();
});

describe("the seeded demo state", () => {
  it("opens with the first two maths lessons done", async () => {
    const maths = of(await path(), MATHS.id);
    expect(maths.slice(0, 2).every((l) => l.isCompleted)).toBe(true);
    expect(maths[2].isCompleted).toBe(false);
    expect(maths[2].isLocked).toBe(false);
  });

  it("reports progress counted off the catalogue, not stored", async () => {
    const { summary } = await localLearningRepository.learningPath();
    expect(summary.totalLessons).toBe(DEMO_TOTAL_LESSONS);
    expect(summary.completedLessons).toBe(2);
    expect(summary.remainingLessons).toBe(DEMO_TOTAL_LESSONS - 2);
    expect(summary.learningProgress).toBe(
      Math.round((2 / DEMO_TOTAL_LESSONS) * 100),
    );
  });

  it("persists nothing but the completions", () => {
    expect(JSON.parse(storage.getItem(LEARNING_STORAGE_KEY)!)).toEqual({
      version: 1,
      completedLessonIds: [MATHS.lessons[0].id, MATHS.lessons[1].id],
    });
  });
});

describe("sequential unlocking", () => {
  it("opens the first lesson of every subject from the start", async () => {
    const nodes = await path();
    for (const subject of DEMO_SUBJECTS) {
      expect(of(nodes, subject.id)[0].isLocked).toBe(false);
    }
  });

  it("locks everything after the frontier", async () => {
    const arabic = of(await path(), ARABIC.id);
    expect(arabic[0].isLocked).toBe(false);
    expect(arabic.slice(1).every((l) => l.isLocked)).toBe(true);
  });

  it("opens exactly the next lesson when one is finished", async () => {
    await localLearningRepository.completeLesson(ARABIC.lessons[0].id);
    const arabic = of(await path(), ARABIC.id);

    expect(arabic[0].isCompleted).toBe(true);
    expect(arabic[1].isLocked).toBe(false);
    expect(arabic[2].isLocked).toBe(true);
  });

  it("leaves the other subjects exactly where they were", async () => {
    const before = of(await path(), MATHS.id).map((l) => l.isLocked);
    await localLearningRepository.completeLesson(ARABIC.lessons[0].id);
    const after = of(await path(), MATHS.id).map((l) => l.isLocked);

    // Finishing an Arabic lesson must not move the maths path.
    expect(after).toEqual(before);
  });

  it("marks the one open unfinished lesson per subject as in progress", async () => {
    for (const subject of DEMO_SUBJECTS) {
      const open = of(await path(), subject.id).filter(
        (l) => !l.isCompleted && !l.isLocked,
      );
      expect(open).toHaveLength(1);
      expect(open[0].status).toBe("InProgress");
      expect(open[0].statusTextAr).toBe("متاح الآن");
    }
  });
});

describe("completion", () => {
  it("survives a reload - the state is read back from storage", async () => {
    await localLearningRepository.completeLesson(ARABIC.lessons[0].id);

    // A fresh read is what a refreshed page does; nothing is held in a module.
    const arabic = of(await path(), ARABIC.id);
    expect(arabic[0].isCompleted).toBe(true);
    expect(
      JSON.parse(storage.getItem(LEARNING_STORAGE_KEY)!).completedLessonIds,
    ).toContain(ARABIC.lessons[0].id);
  });

  it("is idempotent", async () => {
    await localLearningRepository.completeLesson(ARABIC.lessons[0].id);
    await localLearningRepository.completeLesson(ARABIC.lessons[0].id);

    const { summary } = await localLearningRepository.learningPath();
    expect(summary.completedLessons).toBe(3);
  });

  it("moves the current lesson forward", async () => {
    const before = await localLearningRepository.learningPath();
    expect(before.currentLesson?.lessonId).toBe(MATHS.lessons[2].id);

    await localLearningRepository.completeLesson(MATHS.lessons[2].id);

    const after = await localLearningRepository.learningPath();
    expect(after.currentLesson?.lessonId).toBe(MATHS.lessons[3].id);
  });
});

describe("stored state that no longer matches the catalogue", () => {
  it("drops ids the catalogue does not have", async () => {
    storage.setItem(
      LEARNING_STORAGE_KEY,
      JSON.stringify({ version: 1, completedLessonIds: [999999, MATHS.lessons[0].id] }),
    );

    const { summary } = await localLearningRepository.learningPath();
    // 999999 is counted by neither the total nor the completions.
    expect(summary.completedLessons).toBe(1);
    expect(summary.learningProgress).toBeLessThanOrEqual(100);
  });

  it("reseeds an unparseable or outdated payload", async () => {
    storage.setItem(LEARNING_STORAGE_KEY, "{ not json");
    expect((await localLearningRepository.learningPath()).summary.completedLessons).toBe(2);

    storage.setItem(
      LEARNING_STORAGE_KEY,
      JSON.stringify({ version: 0, completedLessonIds: [] }),
    );
    expect((await localLearningRepository.learningPath()).summary.completedLessons).toBe(2);
  });
});

describe("lesson content", () => {
  it("answers each subject's own lessons and nobody else's", async () => {
    const lesson = await localLearningRepository.lesson(ARABIC.lessons[3].id);
    // The one lesson the Figma names, at the position it names.
    expect(lesson.title).toBe("أسرتي وحروف المد");
    expect(lesson.chapterNumber).toBe(2);
    expect(lesson.lessonNumber).toBe(1);
    expect(lesson.subjectName).toBe("اللغة العربية");
  });

  it("rejects a lesson id that is not in the catalogue", async () => {
    await expect(localLearningRepository.lesson(999999)).rejects.toThrow();
  });

  it("carries teaching steps and exercises, and no media at all", async () => {
    const lesson = await localLearningRepository.lesson(MATHS.lessons[0].id);
    expect(lesson.steps.length).toBeGreaterThan(0);
    expect(lesson.steps.some((s) => s.kind === "reading")).toBe(true);
    expect(lesson.steps.some(isExercise)).toBe(true);
    // Nothing on a lesson may name a video.
    expect(JSON.stringify(lesson)).not.toMatch(/video|mp4|youtube/i);
  });
});

describe("every lesson in the catalogue", () => {
  it("teaches something and is finished by answering something", () => {
    for (const lesson of DEMO_SUBJECTS.flatMap((s) => s.lessons)) {
      expect(lesson.steps.some((s) => s.kind === "reading" || s.kind === "card"))
        .toBe(true);
      expect(lesson.steps.filter(isExercise).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("has a reachable answer for every exercise", () => {
    for (const lesson of DEMO_SUBJECTS.flatMap((s) => s.lessons)) {
      for (const step of lesson.steps) {
        if (step.kind === "choice") {
          expect(step.options[step.answer]).toBeDefined();
        }
        if (step.kind === "order") {
          // The shuffled tiles must be the sentence's own words.
          expect([...step.shuffled].sort()).toEqual([...step.words].sort());
        }
        if (step.kind === "blanks") {
          expect(step.answers.every((a) => step.tiles.includes(a))).toBe(true);
          // One placeholder per answer.
          expect(step.template.match(/\{\d+\}/g) ?? []).toHaveLength(
            step.answers.length,
          );
        }
        if (step.kind === "match") {
          expect(step.pairs.length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it("reproduces the exercises the activity frames define", () => {
    const madd = ARABIC.lessons[3];
    expect(madd.title).toBe("أسرتي وحروف المد");

    const ordering = madd.steps.find((s) => s.kind === "order");
    expect(ordering).toMatchObject({
      prompt: "رتب الجملة التالية :",
      words: ["شاهدت", "حوض", "الاسماك", "مع", "عمي"],
    });

    const gaps = madd.steps.find((s) => s.kind === "blanks");
    expect(gaps).toMatchObject({
      prompt: "اكمل حرف المد المناسب للكلمة",
      answers: ["ا", "و"],
    });

    const pairing = madd.steps.find((s) => s.kind === "match");
    expect(pairing?.kind === "match" && pairing.pairs.map((p) => p.left)).toEqual(
      ["أبي", "جدتي", "خالي"],
    );
  });
});

describe("the catalogue itself", () => {
  it("gives every subject its own lessons", () => {
    const ids = DEMO_SUBJECTS.flatMap((s) => s.lessons.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(DEMO_SUBJECTS.every((s) => s.lessons.length > 0)).toBe(true);
  });

  it("carries the six subjects the design shows, in order", () => {
    expect(DEMO_SUBJECTS.map((s) => s.name)).toEqual([
      "الرياضيات",
      "اللغة العربية",
      "اللغة الإنجليزية",
      "العلوم",
      "الحاسوب",
      "التربية الإسلامية",
    ]);
  });
});
