import { describe, expect, it } from "vitest";
import {
  chapterProgress,
  courseAccent,
  courseLessons,
  findLesson,
  nextLesson,
  studentCourses,
} from "./courses";
import type { LearningPathNode } from "@/api/types/student";

/**
 * The courses screens derive their whole hierarchy from the learning path, so
 * the two rules that keep courses apart are worth pinning down: identity is the
 * backend `subjectId`, and one course's content is only ever that course's.
 */
const node = (
  lessonId: number,
  subjectId: number,
  subjectName: string,
  extra: Partial<LearningPathNode> = {},
): LearningPathNode => ({
  lessonId,
  orderNumber: lessonId,
  chapterNumber: 1,
  lessonNumber: lessonId,
  title: `درس ${lessonId}`,
  subjectId,
  subjectName,
  status: "NotStarted",
  isCompleted: false,
  isLocked: false,
  canStart: true,
  statusTextAr: "",
  statusTextEn: "",
  ...extra,
});

describe("studentCourses", () => {
  it("returns each subject once, in path order", () => {
    const path = {
      learningPath: [
        node(1, 7, "الرياضيات"),
        node(2, 7, "الرياضيات", { isCompleted: true }),
        node(3, 3, "اللغة العربية"),
        node(4, 7, "الرياضيات"),
        node(5, 9, "العلوم"),
      ],
    };

    expect(studentCourses(path)).toEqual([
      {
        subjectId: 7,
        subjectName: "الرياضيات",
        lessonsCount: 3,
        completedCount: 1,
      },
      {
        subjectId: 3,
        subjectName: "اللغة العربية",
        lessonsCount: 1,
        completedCount: 0,
      },
      { subjectId: 9, subjectName: "العلوم", lessonsCount: 1, completedCount: 0 },
    ]);
  });

  it("distinguishes two courses that share a display name", () => {
    // The screens must never match on the name; these are different courses.
    const path = {
      learningPath: [node(1, 4, "العلوم"), node(2, 5, "العلوم")],
    };
    expect(studentCourses(path).map((c) => c.subjectId)).toEqual([4, 5]);
  });

  it("survives an absent path and a null subject id", () => {
    expect(studentCourses(undefined)).toEqual([]);
    expect(studentCourses({ learningPath: [] })).toEqual([]);

    const broken = {
      learningPath: [
        { ...node(1, 7, "الرياضيات"), subjectId: null as unknown as number },
        node(2, 7, "الرياضيات"),
      ],
    };
    expect(studentCourses(broken)).toHaveLength(1);
  });
});

describe("courseLessons", () => {
  const path = {
    learningPath: [
      node(1, 7, "الرياضيات"),
      node(2, 3, "اللغة العربية"),
      node(3, 7, "الرياضيات"),
    ],
  };

  it("returns only the selected course's lessons", () => {
    expect(courseLessons(path, 7).map((l) => l.lessonId)).toEqual([1, 3]);
    expect(courseLessons(path, 3).map((l) => l.lessonId)).toEqual([2]);
  });

  it("returns nothing for a course the student does not study", () => {
    // Never a fallback to the first subject on the path.
    expect(courseLessons(path, 99)).toEqual([]);
    expect(courseLessons(path, Number.NaN)).toEqual([]);
  });
});

describe("nextLesson", () => {
  const path = {
    learningPath: [
      node(1, 7, "الرياضيات", { isCompleted: true }),
      node(2, 7, "الرياضيات", { isCompleted: true }),
      node(3, 7, "الرياضيات"),
      node(4, 3, "اللغة العربية", { isLocked: true }),
    ],
  };

  it("returns the next unfinished lesson in path order", () => {
    expect(nextLesson(path, 2)?.lessonId).toBe(3);
  });

  it("crosses into the following subject when the current one is done", () => {
    // The path is one ordered list, so the next lesson can be another
    // subject's - which is exactly what the tail of a course looks like.
    expect(nextLesson(path, 3)?.lessonId).toBe(4);
  });

  it("never scans backwards over a lesson that was skipped", () => {
    const skipped = {
      learningPath: [
        node(1, 7, "الرياضيات"),
        node(2, 7, "الرياضيات", { isCompleted: true }),
      ],
    };
    // Lesson 1 is unfinished but sits *before* the one just completed.
    expect(nextLesson(skipped, 2)).toBeNull();
  });

  it("returns null at the end of the path and for an unknown lesson", () => {
    expect(nextLesson(path, 4)).toBeNull();
    expect(nextLesson(path, 999)).toBeNull();
    expect(nextLesson(undefined, 1)).toBeNull();
  });
});

describe("chapterProgress", () => {
  const path = {
    learningPath: [
      node(1, 7, "الرياضيات", { chapterNumber: 1, isCompleted: true }),
      node(2, 7, "الرياضيات", { chapterNumber: 1, isCompleted: true }),
      node(3, 7, "الرياضيات", { chapterNumber: 2 }),
      // Same chapter number, different subject - must not be counted in.
      node(4, 3, "اللغة العربية", { chapterNumber: 1 }),
    ],
  };

  it("counts only the lesson's own subject and chapter", () => {
    expect(chapterProgress(path, findLesson(path, 1))).toEqual({
      completed: 2,
      total: 2,
      percent: 100,
    });
    expect(chapterProgress(path, findLesson(path, 3))).toEqual({
      completed: 0,
      total: 1,
      percent: 0,
    });
  });

  it("does not divide by zero for a lesson that is not on the path", () => {
    expect(chapterProgress(path, undefined)).toEqual({
      completed: 0,
      total: 0,
      percent: 0,
    });
  });
});

describe("courseAccent", () => {
  it("cycles rather than running off the end of the palette", () => {
    expect(courseAccent(4)).toBe(courseAccent(0));
    expect(courseAccent(9)).toBe(courseAccent(1));
  });
});
