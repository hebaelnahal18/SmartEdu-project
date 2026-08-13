import { studentService } from "@/services/student.service";
import { lessonsService } from "@/services/shared.service";
import {
  DEMO_SUBJECTS,
  DEMO_TOTAL_LESSONS,
  findDemoLesson,
  subjectOfLesson,
} from "@/portals/student/learning/catalog";
import {
  markLessonCompleted,
  readLearningState,
  resetLearningState,
} from "@/portals/student/learning/storage";
import type { LessonStep } from "@/portals/student/learning/types";
import type {
  LearningPath,
  LearningPathNode,
  StudentRef,
} from "@/api/types/student";
import type { LessonDetails } from "@/api/types/shared";

/**
 * Where the Learning screens get their data.
 *
 * Two implementations behind one interface. `local` runs the whole experience
 * off the demo catalogue and `localStorage`; `api` is the original wiring to
 * `/api/StudentDashboard/learning-path`, `/api/Lessons/{id}/details` and
 * `POST /lessons/{id}/complete`, kept intact and working.
 *
 * The screens never import either one - they go through the hooks in
 * `useStudent`, which go through `learningRepository`. Switching the demo back
 * to the backend is the one-line change at `LEARNING_SOURCE` below; no page,
 * component, type or query key moves.
 *
 * The local implementation returns the app's existing `LearningPath` and
 * `LessonDetails` shapes rather than its own, which is what lets all nine
 * Learning screens stay exactly as they were.
 */
/**
 * A lesson as the lesson screen reads it.
 *
 * `steps` is the lesson itself - the teaching and the exercises it is finished
 * by. There is no media on this shape at all: the learning experience is read
 * and worked through, never watched.
 */
export interface LessonContent {
  id: number;
  title: string;
  overview: string;
  subjectId: number;
  subjectName: string;
  chapterNumber: number;
  lessonNumber: number;
  durationMinutes: number;
  steps: LessonStep[];
}

export interface LearningRepository {
  learningPath(): Promise<LearningPath>;
  lesson(lessonId: number): Promise<LessonContent>;
  completeLesson(lessonId: number): Promise<unknown>;
}

/* ------------------------------------------------------------------------ */
/* Local                                                                     */
/* ------------------------------------------------------------------------ */

/**
 * `LearningPath.student` is part of the API's shape but nothing on any Learning
 * screen reads it - the student's name, photo and class all come from
 * `/api/StudentDashboard/my-dashboard`, which the demo does not replace. It is
 * filled in as empty rather than invented.
 */
const NO_STUDENT: StudentRef = {
  id: 0,
  fullName: "",
  studentNumber: "",
  gradeLevel: "",
  className: "",
  riskStatus: "",
  imageUrl: "",
};

/**
 * The path, derived from the catalogue and the completion set.
 *
 * Locking is sequential **within a subject**: a lesson is open once the lesson
 * before it in the same subject is finished, and the first lesson of every
 * subject is open from the start. Because the rule only ever looks at the
 * previous lesson of the same subject, finishing a maths lesson cannot unlock
 * an Arabic one - the six subjects advance independently.
 *
 * That rule also means each subject has at most one lesson that is unlocked and
 * unfinished - its frontier - which is what `InProgress` marks.
 */
function buildLearningPath(): LearningPath {
  const done = new Set(readLearningState().completedLessonIds);
  const nodes: LearningPathNode[] = [];

  for (const subject of [...DEMO_SUBJECTS].sort((a, b) => a.order - b.order)) {
    let previousCompleted = true; // the first lesson of a subject is always open

    for (const lesson of subject.lessons) {
      const isCompleted = done.has(lesson.id);
      const isLocked = !previousCompleted;

      nodes.push({
        lessonId: lesson.id,
        orderNumber: nodes.length + 1,
        chapterNumber: lesson.chapterNumber,
        lessonNumber: lesson.lessonNumber,
        title: lesson.title,
        subjectId: subject.id,
        subjectName: subject.name,
        status: isCompleted
          ? "Completed"
          : isLocked
            ? "Locked"
            : "InProgress",
        isCompleted,
        isLocked,
        canStart: !isLocked,
        statusTextAr: isCompleted
          ? "مكتمل"
          : isLocked
            ? "مقفل"
            : "متاح الآن",
        statusTextEn: isCompleted
          ? "Completed"
          : isLocked
            ? "Locked"
            : "Available",
      });

      previousCompleted = isCompleted;
    }
  }

  const completedLessons = nodes.filter((node) => node.isCompleted).length;

  return {
    student: NO_STUDENT,
    summary: {
      totalLessons: DEMO_TOTAL_LESSONS,
      completedLessons,
      remainingLessons: DEMO_TOTAL_LESSONS - completedLessons,
      /* Derived, never stored. A percentage kept in storage is a second copy of
         a fact the completion set already holds. */
      learningProgress: DEMO_TOTAL_LESSONS
        ? Math.round((completedLessons / DEMO_TOTAL_LESSONS) * 100)
        : 0,
    },
    /* The first lesson anywhere on the path that is open and unfinished. */
    currentLesson:
      nodes.find((node) => !node.isCompleted && !node.isLocked) ?? null,
    learningPath: nodes,
  };
}

/** One lesson and the steps it is worked through. */
function buildLessonContent(lessonId: number): LessonContent {
  const lesson = findDemoLesson(lessonId);
  const subject = subjectOfLesson(lessonId);

  if (!lesson || !subject) {
    /* The screens treat a rejection as "lesson not found", which is what an
       unknown id is. */
    throw new Error("لم يتم العثور على هذا الدرس");
  }

  return {
    id: lesson.id,
    title: lesson.title,
    overview: lesson.description,
    subjectId: subject.id,
    subjectName: subject.name,
    chapterNumber: lesson.chapterNumber,
    lessonNumber: lesson.lessonNumber,
    durationMinutes: lesson.durationMinutes,
    steps: lesson.steps,
  };
}

export const localLearningRepository: LearningRepository = {
  learningPath: () => Promise.resolve(buildLearningPath()),
  lesson: (lessonId) => {
    try {
      return Promise.resolve(buildLessonContent(lessonId));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  },
  /* Local only - no request is made. Completing a demo lesson must never post
     to the real backend, which does not have these lessons. */
  completeLesson: (lessonId) =>
    Promise.resolve(markLessonCompleted(lessonId)),
};

/* ------------------------------------------------------------------------ */
/* API                                                                       */
/* ------------------------------------------------------------------------ */

/**
 * The original wiring, untouched and ready to switch back on.
 *
 * `steps` comes back empty: the backend stores a lesson's title, overview and
 * attachments, and has no interactive content of any kind to serve. Switching
 * to this source therefore gives real lessons with nothing to work through
 * until the API grows somewhere to keep teaching steps and exercises - which is
 * exactly the gap the local catalogue is standing in for.
 */
export const apiLearningRepository: LearningRepository = {
  learningPath: () => studentService.learningPath(),
  lesson: (lessonId) =>
    lessonsService.details(lessonId).then(
      (details: LessonDetails): LessonContent => ({
        id: details.id,
        title: details.title,
        overview: details.overview,
        subjectId: 0,
        subjectName: details.subjectName,
        chapterNumber: details.chapterNumber,
        lessonNumber: details.lessonNumber,
        durationMinutes: details.durationMinutes,
        steps: [],
      }),
    ),
  completeLesson: (lessonId) => studentService.completeLesson(lessonId),
};

/* ------------------------------------------------------------------------ */

/**
 * Which one is live.
 *
 * `"local"` for the presentation. Set this to `"api"` to put the Learning
 * screens back on the backend - that is the entire switch.
 */
export const LEARNING_SOURCE: "local" | "api" = "local";

export const IS_LOCAL_LEARNING = LEARNING_SOURCE === "local";

export const learningRepository: LearningRepository = IS_LOCAL_LEARNING
  ? localLearningRepository
  : apiLearningRepository;

/**
 * Put the demo back to its opening state.
 *
 * Exposed on `window` below rather than as a control in the student UI - the
 * design has no such control and the presentation should not show one. Call
 * `resetStudentLearningDemo()` in the browser console, then reload.
 */
export function resetStudentLearningDemo(): void {
  resetLearningState();
}

declare global {
  interface Window {
    resetStudentLearningDemo?: () => void;
  }
}

if (typeof window !== "undefined") {
  window.resetStudentLearningDemo = () => {
    resetStudentLearningDemo();
    // Nothing is subscribed to storage directly; a reload is the simple truth.
    window.location.reload();
  };
}
