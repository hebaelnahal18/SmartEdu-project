/**
 * GET /api/TeacherDashboard/classes/{schoolClassId}/subjects/{subjectId}/lessons
 *
 * Captured from the live API. Kept apart from `teacher.ts` only because this
 * one endpoint carries per-lesson progress the others do not.
 */
import type { TeacherIdentity } from "@/api/types/teacher";

export interface TeacherLessonRow {
  lessonId: number;
  title: string;
  overview: string;
  lessonNumber: number;
  chapterNumber: number;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
  /** "Published" | "Draft" - `statusText` is the Arabic label. */
  status: string;
  statusText: string;
  subjectId: number;
  subjectName: string;
  schoolClassId: number;
  className: string;
  studentsCount: number;
  resourcesCount: number;
  quizzesCount: number;
  quizQuestionsCount: number;
  completedStudents: number;
  progressPercentage: number;
}

export interface TeacherClassLessons {
  teacher: TeacherIdentity;
  classInfo: {
    schoolClassId: number;
    subjectId: number;
    subjectName: string;
    className: string;
  };
  totalLessons: number;
  lessons: TeacherLessonRow[];
}
