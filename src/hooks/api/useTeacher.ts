import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  teacherService,
  type TeacherListFilters,
} from "@/services/teacher.service";
import { queryKeys } from "@/hooks/api/queryKeys";
import type { ApiError } from "@/api/interceptors/error";
import type { TeacherQuizQuestionDto } from "@/api/types/models";

type R<T extends (...a: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

export function useTeacherHome() {
  return useQuery<R<typeof teacherService.home>, ApiError>({
    queryKey: queryKeys.teacher.home(),
    queryFn: teacherService.home,
  });
}

export function useTeacherClasses() {
  return useQuery<R<typeof teacherService.classes>, ApiError>({
    queryKey: queryKeys.teacher.classes(),
    queryFn: teacherService.classes,
  });
}

/**
 * The teacher's week.
 *
 * Resolved from the bearer token, so unlike the old id-keyed schedule route
 * this needs no prerequisite query and is never gated.
 */
export function useTeacherCalendar(weekStart: string) {
  return useQuery<R<typeof teacherService.calendar>, ApiError>({
    queryKey: queryKeys.teacher.calendar.week(weekStart),
    queryFn: () => teacherService.calendar(weekStart),
    /* Each week is its own request, so without this the grid unmounts to a
       skeleton on every arrow press. Holding the previous week on screen until
       the next one lands keeps the navigation continuous - the layout never
       collapses and the header stays put. */
    placeholderData: keepPreviousData,
  });
}

export function useTeacherStudents(filters: TeacherListFilters = {}) {
  return useQuery<R<typeof teacherService.students>, ApiError>({
    // Filters are part of the cache identity: two filter sets are two results.
    queryKey: queryKeys.teacher.students.list(filters),
    queryFn: () => teacherService.students(filters),
  });
}

export function useTeacherStudentDetail(studentId: number | undefined) {
  return useQuery<R<typeof teacherService.studentDetail>, ApiError>({
    queryKey: queryKeys.teacher.student.detail(studentId ?? 0),
    queryFn: () => teacherService.studentDetail(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

/**
 * The rows behind the student detail tabs.
 *
 * Each takes `enabled` on top of the id: the four tabs share one screen and
 * only one is on show, so the other three requests are not made until their tab
 * is opened.
 */
export function useTeacherStudentGrades(
  studentId: number | undefined,
  enabled = true,
) {
  return useQuery<R<typeof teacherService.studentGrades>, ApiError>({
    queryKey: queryKeys.teacher.student.grades(studentId ?? 0),
    queryFn: () => teacherService.studentGrades(studentId!),
    enabled: enabled && typeof studentId === "number" && studentId > 0,
  });
}

export function useTeacherStudentAttendance(
  studentId: number | undefined,
  enabled = true,
) {
  return useQuery<R<typeof teacherService.studentAttendance>, ApiError>({
    queryKey: queryKeys.teacher.student.attendance(studentId ?? 0),
    queryFn: () => teacherService.studentAttendance(studentId!),
    enabled: enabled && typeof studentId === "number" && studentId > 0,
  });
}

export function useTeacherStudentSubmissions(
  studentId: number | undefined,
  enabled = true,
) {
  return useQuery<R<typeof teacherService.studentSubmissions>, ApiError>({
    queryKey: queryKeys.teacher.student.submissions(studentId ?? 0),
    queryFn: () => teacherService.studentSubmissions(studentId!),
    enabled: enabled && typeof studentId === "number" && studentId > 0,
  });
}

export function useTeacherAssignments(filters: TeacherListFilters = {}) {
  return useQuery<R<typeof teacherService.assignments>, ApiError>({
    queryKey: queryKeys.teacher.assignments.list(filters),
    queryFn: () => teacherService.assignments(filters),
  });
}

export function useTeacherAnnouncements() {
  return useQuery<R<typeof teacherService.announcements>, ApiError>({
    queryKey: queryKeys.teacher.announcements(),
    queryFn: teacherService.announcements,
  });
}

export function useTeacherSettings() {
  return useQuery<R<typeof teacherService.settings>, ApiError>({
    queryKey: queryKeys.teacher.settings(),
    queryFn: teacherService.settings,
  });
}

export function useTeacherClassLessons(
  schoolClassId: number | undefined,
  subjectId: number | undefined,
) {
  return useQuery<R<typeof teacherService.lessonsFor>, ApiError>({
    queryKey: queryKeys.teacher.lessons(schoolClassId ?? 0, subjectId ?? 0),
    queryFn: () => teacherService.lessonsFor(schoolClassId!, subjectId!),
    enabled: Boolean(schoolClassId && subjectId),
  });
}

export function useTeacherLessonDetail(lessonId: number | undefined) {
  return useQuery<R<typeof teacherService.lessonDetail>, ApiError>({
    queryKey: queryKeys.teacher.lesson.detail(lessonId ?? 0),
    queryFn: () => teacherService.lessonDetail(lessonId!),
    enabled: typeof lessonId === "number" && lessonId > 0,
  });
}

export function useTeacherLessonQuiz(lessonId: number | undefined) {
  return useQuery<R<typeof teacherService.lessonQuiz>, ApiError>({
    queryKey: queryKeys.teacher.lesson.quiz(lessonId ?? 0),
    queryFn: () => teacherService.lessonQuiz(lessonId!),
    enabled: typeof lessonId === "number" && lessonId > 0,
  });
}

/**
 * A lesson's videos or its files.
 *
 * The teacher-scoped routes rather than `/api/Lessons/{id}/details`: they carry
 * `contentId`, the size, the upload date and the view/download counts the
 * assets table draws, none of which the shared lesson payload reports.
 */
export function useTeacherLessonVideos(lessonId: number | undefined) {
  return useQuery<R<typeof teacherService.lessonVideos>, ApiError>({
    queryKey: queryKeys.teacher.lesson.assets(lessonId ?? 0, "videos"),
    queryFn: () => teacherService.lessonVideos(lessonId!),
    enabled: typeof lessonId === "number" && lessonId > 0,
  });
}

export function useTeacherLessonFiles(lessonId: number | undefined) {
  return useQuery<R<typeof teacherService.lessonFiles>, ApiError>({
    queryKey: queryKeys.teacher.lesson.assets(lessonId ?? 0, "files"),
    queryFn: () => teacherService.lessonFiles(lessonId!),
    enabled: typeof lessonId === "number" && lessonId > 0,
  });
}

/** The teacher's own latest submissions, across every class they teach. */
export function useLatestSubmissions() {
  return useQuery<R<typeof teacherService.latestSubmissions>, ApiError>({
    queryKey: queryKeys.teacher.latestSubmissions(),
    queryFn: teacherService.latestSubmissions,
  });
}

/* --- Mutations ----------------------------------------------------------- */

/** Upload a video or a file onto a lesson, then refresh that lesson's table. */
export function useUploadLessonAsset(
  lessonId: number | undefined,
  kind: "videos" | "files",
) {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, FormData>({
    mutationFn: (body: FormData) =>
      kind === "videos"
        ? teacherService.uploadLessonVideo(lessonId!, body)
        : teacherService.uploadLessonFile(lessonId!, body),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.assets(lessonId ?? 0, kind),
      });
      // The lesson header counts its own resources.
      void qc.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.detail(lessonId ?? 0),
      });
    },
  });
}

/** Rename an asset, retitle it, or swap the stored file for a new one. */
export function useUpdateLessonAsset(
  lessonId: number | undefined,
  kind: "videos" | "files",
) {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, { contentId: number; body: FormData }>({
    mutationFn: ({ contentId, body }) =>
      kind === "videos"
        ? teacherService.updateLessonVideo(contentId, body)
        : teacherService.updateLessonFile(contentId, body),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({
          queryKey: queryKeys.teacher.lesson.assets(lessonId ?? 0, kind),
        }),
        qc.invalidateQueries({
          queryKey: queryKeys.teacher.lesson.detail(lessonId ?? 0),
        }),
      ]),
  });
}

export function useDeleteLessonContent(
  lessonId: number | undefined,
  kind: "videos" | "files",
) {
  const qc = useQueryClient();
  /* `ApiError` named explicitly, as everywhere else: left to inference React
     Query types the error as a plain `Error`, and the normalised `status` the
     interceptor attaches - which `ConfirmDialog` needs to report a failure -
     is then invisible to the caller. */
  return useMutation<unknown, ApiError, number>({
    mutationFn: (contentId: number) =>
      teacherService.deleteLessonContent(contentId),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.assets(lessonId ?? 0, kind),
      });
      void qc.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.detail(lessonId ?? 0),
      });
    },
  });
}

/**
 * Set an assignment for a class.
 *
 * Three caches go stale at once: the assignments table itself, the dashboard
 * (which counts assignments in its summary) and the calendar (an assignment is
 * an item on its due date). The calendar is keyed per week and the due date can
 * be any week, so the whole prefix goes rather than one week.
 */
export function useCreateAssignment() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof teacherService.createAssignment>,
    ApiError,
    Parameters<typeof teacherService.createAssignment>[0]
  >({
    mutationFn: teacherService.createAssignment,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.teacher.assignments.all() }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.home() }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.calendar.all() }),
      ]),
  });
}

/**
 * Create a lesson.
 *
 * Invalidated by the pair the lesson was filed under rather than by a blanket
 * prefix: `queryKeys.teacher.lessons` is keyed by class *and* subject, so the
 * body already names the one cache entry that changed. The home screen counts
 * lessons, so it refreshes too.
 */
export function useCreateLesson() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof teacherService.createLesson>,
    ApiError,
    Parameters<typeof teacherService.createLesson>[0]
  >({
    mutationFn: teacherService.createLesson,
    onSuccess: (_data, body) =>
      Promise.all([
        qc.invalidateQueries({
          queryKey: queryKeys.teacher.lessons(
            body.schoolClassId,
            body.subjectId,
          ),
        }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.home() }),
      ]),
  });
}

/* Reading, editing and deleting one assignment are in `useAssignments` - the
   admin portal drives the same routes and both tables have to refresh. */

/**
 * Mark a submission.
 *
 * The dashboard's list and the teacher's own summary both carry a score, so
 * both are refreshed. A student's own submissions list is keyed by student id,
 * which this row does not report, so it is left to refetch on its next visit.
 */
export function useGradeSubmission() {
  const qc = useQueryClient();
  return useMutation<
    unknown,
    ApiError,
    { id: number; score: number; totalMarks: number }
  >({
    mutationFn: ({ id, score, totalMarks }) =>
      teacherService.gradeSubmission(id, score, totalMarks),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({
          queryKey: queryKeys.teacher.latestSubmissions(),
        }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.home() }),
      ]),
  });
}

/**
 * Add a session to the timetable.
 *
 * The calendar is keyed per week and a recurring session shows up in all of
 * them, so the whole prefix is invalidated rather than the week on screen.
 * `/home` lists the next few sessions too.
 */
export function useCreateScheduleEntry() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof teacherService.createScheduleEntry>,
    ApiError,
    Parameters<typeof teacherService.createScheduleEntry>[0]
  >({
    mutationFn: teacherService.createScheduleEntry,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.teacher.calendar.all() }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.home() }),
      ]),
  });
}

/** Add a question to a lesson's quiz. */
export function useAddQuizQuestion(lessonId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TeacherQuizQuestionDto) =>
      teacherService.addQuizQuestion(lessonId!, body),
    /* Returned, not `void`ed, so `mutateAsync` resolves only once the quiz has
       actually been refetched. The builder re-seeds its editor the moment the
       mutation settles; when this was fire-and-forget it re-seeded from the
       stale copy that still had the old questions, marked the quiz as seeded,
       and then ignored the fresh data when it landed - the question the teacher
       had just added never appeared. */
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({
          queryKey: queryKeys.teacher.lesson.quiz(lessonId ?? 0),
        }),
        // The lesson header counts its own questions.
        qc.invalidateQueries({
          queryKey: queryKeys.teacher.lesson.detail(lessonId ?? 0),
        }),
      ]),
  });
}

/**
 * Update the teacher's own profile.
 *
 * `PUT /profile` replaces rather than patches, so the form always sends all
 * four fields. The settings query is refetched afterwards, and `/home` too
 * because the dashboard greets the teacher by name.
 */
export function useUpdateTeacherProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: teacherService.updateProfile,
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.teacher.settings() }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.home() }),
      ]),
  });
}

export function useChangeTeacherPassword() {
  return useMutation({ mutationFn: teacherService.changePassword });
}

export function usePublishQuiz(lessonId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (quizId: number) => teacherService.publishQuiz(quizId),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.quiz(lessonId),
      });
      void qc.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.detail(lessonId),
      });
    },
  });
}
