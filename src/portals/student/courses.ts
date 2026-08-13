import type { LearningPath, LearningPathNode } from "@/api/types/student";

/**
 * The student's courses, derived from the one endpoint that knows them.
 *
 * There is no `/api/StudentDashboard/subjects`. `/api/Subjects` exists but is
 * the school's whole catalogue - it is not scoped to an account, so it would
 * list subjects this student does not study. The learning path *is* the
 * student's own curriculum: `GET /api/StudentDashboard/learning-path` returns
 * every lesson they can reach, each carrying its real `subjectId` and
 * `subjectName`, so the set of courses is the set of subjects on it.
 *
 * That also means the review screens need no extra request - the path is
 * already in the cache from the review tab.
 *
 * Identity is `subjectId` throughout. Nothing here or downstream matches on the
 * Arabic name: two subjects can share a display name, a name can be renamed,
 * and a name is not what `?subjectId=` takes.
 */

export interface StudentCourse {
  subjectId: number;
  /** Whatever the API called it; may legitimately be empty. */
  subjectName: string;
  lessonsCount: number;
  completedCount: number;
}

/** `subjectId` is `int32` in the spec, but a null field must not become NaN. */
function validSubjectId(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Is this node a lesson the student can actually open?
 *
 * Every consumer of the path addresses a node by `lessonId` - the row links to
 * `/student/lesson/{id}`, React keys on it, `nextLesson` scans for it. A node
 * without one is not a lesson this app can do anything with: it renders as a
 * link to `/student/lesson/undefined`, a duplicate `undefined` key, and a title
 * that is blank because the same payload carries no `title` either.
 *
 * So it is dropped here rather than defended against at each of the nine
 * screens that read the path. Dropping is also the honest count: a course whose
 * lessons did not arrive has none to show, and reporting one anyway - which is
 * what the unfiltered list did - overstates the curriculum.
 */
function isAddressableLesson(node: LearningPathNode | undefined): boolean {
  return (
    node !== undefined &&
    typeof node.lessonId === "number" &&
    Number.isFinite(node.lessonId)
  );
}

/**
 * Distinct subjects, in the order the path first reaches them.
 *
 * Path order is the school's own sequencing, so it beats sorting by name or by
 * id - both of which would reorder the courses under the student every time the
 * curriculum changed.
 */
export function studentCourses(
  path: Pick<LearningPath, "learningPath"> | undefined,
): StudentCourse[] {
  const courses: StudentCourse[] = [];
  const seen = new Map<number, StudentCourse>();

  for (const lesson of path?.learningPath ?? []) {
    if (!validSubjectId(lesson?.subjectId)) continue;
    if (!isAddressableLesson(lesson)) continue;

    let course = seen.get(lesson.subjectId);
    if (!course) {
      course = {
        subjectId: lesson.subjectId,
        subjectName: lesson.subjectName ?? "",
        lessonsCount: 0,
        completedCount: 0,
      };
      seen.set(lesson.subjectId, course);
      courses.push(course);
    }

    course.lessonsCount += 1;
    if (lesson.isCompleted) course.completedCount += 1;
  }

  return courses;
}

/** One course's lessons, in path order. Never a fallback to another course. */
export function courseLessons(
  path: Pick<LearningPath, "learningPath"> | undefined,
  subjectId: number,
): LearningPathNode[] {
  if (!validSubjectId(subjectId)) return [];
  return (path?.learningPath ?? []).filter(
    (lesson) => lesson?.subjectId === subjectId && isAddressableLesson(lesson),
  );
}

/** One lesson on the path, found by its backend id. */
export function findLesson(
  path: Pick<LearningPath, "learningPath"> | undefined,
  lessonId: number,
): LearningPathNode | undefined {
  if (!validSubjectId(lessonId)) return undefined;
  return (path?.learningPath ?? []).find(
    (lesson) => lesson?.lessonId === lessonId,
  );
}

/**
 * What to do after finishing `lessonId`.
 *
 * The path is one ordered list across every subject, so "next" is the next
 * entry on it the student has not finished - scanned forward from the lesson
 * they just left, never restarted from the top. Scanning from the top would
 * send someone who completed lesson 9 back to a lesson 2 they had skipped,
 * which is not what "الدرس التالي" means.
 *
 * `null` when nothing follows: the student is at the end of the path, and the
 * completion screen says so rather than offering a control that goes nowhere.
 *
 * Lock state is not filtered on here. The server unlocks the next node as part
 * of `POST /lessons/{id}/complete`, and this is read after that mutation has
 * invalidated the path - so the caller reads `isLocked` off the returned node
 * rather than having it silently skipped.
 */
export function nextLesson(
  path: Pick<LearningPath, "learningPath"> | undefined,
  lessonId: number,
): LearningPathNode | null {
  const lessons = path?.learningPath ?? [];
  const from = lessons.findIndex((lesson) => lesson?.lessonId === lessonId);
  if (from === -1) return null;

  for (let i = from + 1; i < lessons.length; i += 1) {
    if (!lessons[i]?.isCompleted) return lessons[i];
  }
  return null;
}

/**
 * How far through its chapter a lesson's own chapter has got.
 *
 * The completion frame reports a percentage over "المرحلة" - a stage - and the
 * only grouping the API puts a lesson into above the subject is
 * `chapterNumber`, which every path node carries. So a stage is a chapter, and
 * this is the real count of that chapter's finished lessons rather than the
 * account-wide `summary.learningProgress` the path screens show.
 *
 * `total` is 0 for a lesson that is not on the path; the caller renders nothing
 * rather than dividing by it.
 */
export function chapterProgress(
  path: Pick<LearningPath, "learningPath"> | undefined,
  lesson: LearningPathNode | undefined,
): { completed: number; total: number; percent: number } {
  if (!lesson) return { completed: 0, total: 0, percent: 0 };

  const siblings = (path?.learningPath ?? []).filter(
    (node) =>
      node?.subjectId === lesson.subjectId &&
      node?.chapterNumber === lesson.chapterNumber,
  );
  const completed = siblings.filter((node) => node.isCompleted).length;

  return {
    completed,
    total: siblings.length,
    percent: siblings.length
      ? Math.round((completed / siblings.length) * 100)
      : 0,
  };
}

/**
 * Accent + type weight, cycled by position.
 *
 * The four subject cards on the review frame (`2123:784`) carry four different
 * accents beneath them and, oddly, two different type weights. The palette is
 * the frame's; the *courses* are the API's, so this is indexed by position and
 * wraps - keying a colour to a subject id would break the moment the school
 * added a subject.
 */
export const COURSE_ACCENTS = [
  { accent: "#1d8bff", weight: 500 },
  { accent: "#ffa629", weight: 500 },
  { accent: "#cb0079", weight: 600 },
  { accent: "#1dbf90", weight: 600 },
] as const;

export function courseAccent(index: number) {
  return COURSE_ACCENTS[index % COURSE_ACCENTS.length];
}
