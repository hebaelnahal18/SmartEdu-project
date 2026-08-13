import { api } from "@/api/client";
import type {
  TeacherAnnouncements,
  TeacherAssignments,
  TeacherCalendar,
  TeacherClasses,
  TeacherHome,
  TeacherLessonDetail,
  TeacherLessonFiles,
  TeacherLessonQuiz,
  TeacherLessonVideos,
  TeacherSettings,
  TeacherStudentDetail,
  TeacherStudents,
  TeacherSubmission,
} from "@/api/types/teacher";
import type { TeacherClassLessons } from "@/api/types/teacher-lessons";
import type {
  AttendanceRecord,
  ChangeTeacherPasswordDto,
  ClassAssignmentCreateDto,
  Grade,
  LessonCreateDto,
  StudentSubmission,
  UpdateTeacherProfileDto,
  TeacherQuizQuestionDto,
  TeacherScheduleCreateDto,
} from "@/api/types/models";

/**
 * `/api/TeacherDashboard/*`.
 *
 * Like the student routes, every one of these resolves the teacher from the
 * bearer token, so none takes a teacher id.
 *
 * The list endpoints accept optional filters as query parameters
 * (`schoolClassId`, `subjectId`, `status`, `search`); they are passed through
 * verbatim so a screen can filter server-side rather than in the browser.
 */
export interface TeacherListFilters {
  schoolClassId?: number;
  subjectId?: number;
  status?: string;
  search?: string;
}

export const teacherService = {
  home: () =>
    api.get<TeacherHome>("/api/TeacherDashboard/home").then((r) => r.data),

  classes: () =>
    api
      .get<TeacherClasses>("/api/TeacherDashboard/classes")
      .then((r) => r.data),

  /**
   * The teacher's week, resolved and dated.
   *
   * `weekStart` is a plain `YYYY-MM-DD`; the API answers with that week's
   * occurrences, so moving between weeks is a request rather than a filter.
   */
  calendar: (weekStart: string) =>
    api
      .get<TeacherCalendar>("/api/TeacherDashboard/calendar", {
        params: { weekStart },
      })
      .then((r) => r.data),

  students: (params: TeacherListFilters = {}) =>
    api
      .get<TeacherStudents>("/api/TeacherDashboard/students", { params })
      .then((r) => r.data),

  studentDetail: (studentId: number) =>
    api
      .get<TeacherStudentDetail>(
        `/api/TeacherDashboard/students/${studentId}/details`,
      )
      .then((r) => r.data),

  /* One student's rows, read from the shared controllers.
   *
   * `/students/{id}/details` answers with headline figures only - an average, a
   * percentage, a completed/total pair - and nothing to list. The three tabs
   * behind the overview need the records themselves, and these are the only
   * endpoints in the spec that carry them. They are not teacher-scoped routes,
   * so they report ids where the dashboard payloads report names; the screen
   * resolves the subject against the teacher's own list. */
  studentGrades: (studentId: number) =>
    api.get<Grade[]>(`/api/Grades/student/${studentId}`).then((r) => r.data),

  studentAttendance: (studentId: number) =>
    api
      .get<AttendanceRecord[]>(`/api/Attendance/student/${studentId}`)
      .then((r) => r.data),

  studentSubmissions: (studentId: number) =>
    api
      .get<StudentSubmission[]>(`/api/StudentSubmissions/student/${studentId}`)
      .then((r) => r.data),

  /**
   * Mark a submission.
   *
   * `score` and `totalMarks` are query parameters, not a body - the endpoint
   * takes no request body at all.
   */
  gradeSubmission: (id: number, score: number, totalMarks: number) =>
    api
      .put(`/api/StudentSubmissions/${id}/grade`, null, {
        params: { score, totalMarks },
      })
      .then((r) => r.data),

  assignments: (params: TeacherListFilters = {}) =>
    api
      .get<TeacherAssignments>("/api/TeacherDashboard/assignments", { params })
      .then((r) => r.data),

  /**
   * Set one assignment for a whole class.
   *
   * The only teacher write that does not live under `/api/TeacherDashboard`:
   * creation is on the shared `Assignments` controller, which resolves the
   * teacher from the bearer token exactly as the dashboard routes do, so the
   * body carries the class and subject but no teacher id. Swagger declares the
   * response as a bare `200 OK` and returns nothing worth typing.
   */
  createAssignment: (body: ClassAssignmentCreateDto) =>
    api.post("/api/Assignments/class", body).then((r) => r.data),

  /* Reading, editing and deleting one assignment live in
     `assignments.service` - the admin portal drives the same three routes. */

  /**
   * Add a session to the teacher's own timetable.
   *
   * `/my-schedule` rather than `POST /api/Schedules`: the plain route takes a
   * `teacherId` in the body, and this one resolves the teacher from the bearer
   * token like every other route on these screens.
   *
   * `startTime` and `endTime` are .NET `TimeSpan`s, which serialise as
   * `HH:mm:ss` - a `<input type="time">` gives `HH:mm`, so the caller pads the
   * seconds on.
   */
  createScheduleEntry: (body: TeacherScheduleCreateDto) =>
    api.post("/api/Schedules/my-schedule", body).then((r) => r.data),

  announcements: () =>
    api
      .get<TeacherAnnouncements>("/api/TeacherDashboard/announcements")
      .then((r) => r.data),

  settings: () =>
    api
      .get<TeacherSettings>("/api/TeacherDashboard/settings")
      .then((r) => r.data),

  latestSubmissions: () =>
    api
      .get<TeacherSubmission[]>("/api/TeacherDashboard/latest-submissions")
      .then((r) => r.data),

  /** `gradeLevel` is required - the endpoint 400s without it. */
  lessonsFor: (schoolClassId: number, subjectId: number) =>
    api
      .get<TeacherClassLessons>(
        `/api/TeacherDashboard/classes/${schoolClassId}/subjects/${subjectId}/lessons`,
      )
      .then((r) => r.data),

  /**
   * Create a lesson - `POST /api/Lessons`, body `LessonCreateDto`.
   *
   * The one lesson write that is not under `/api/TeacherDashboard`, and the one
   * teacher write whose body carries a `teacherId` rather than resolving the
   * teacher from the bearer token. It is taken from
   * `/api/TeacherDashboard/classes`, which reports the signed-in teacher's own
   * `teacherId` - never from the auth store, whose `id` is the *AppUser* id
   * from the token's `nameidentifier` claim and is a different number.
   *
   * **`lessonId` in a creation body.** The spec marks it required, which reads
   * like a client-chosen primary key. It is not: the same `LessonCreateDto` is
   * the body of `PUT /api/Lessons/{id}`, so the field is there for the update
   * half of a shared DTO and the create half has nothing to put in it. It is
   * sent as `0` - the .NET default for a non-nullable `int` that was never
   * set - which is what an omitted field would deserialise to anyway.
   *
   * Swagger declares the response as a bare `200 OK` with no body, so there is
   * no created id to read back; the caller refetches the class's lesson list.
   */
  createLesson: (body: LessonCreateDto) =>
    api.post("/api/Lessons", body).then((r) => r.data),

  lessonDetail: (lessonId: number) =>
    api
      .get<TeacherLessonDetail>(
        `/api/TeacherDashboard/lessons/${lessonId}/details`,
      )
      .then((r) => r.data),

  lessonQuiz: (lessonId: number) =>
    api
      .get<TeacherLessonQuiz>(`/api/TeacherDashboard/lessons/${lessonId}/quiz`)
      .then((r) => r.data),

  addQuizQuestion: (lessonId: number, body: TeacherQuizQuestionDto) =>
    api
      .post(`/api/TeacherDashboard/lessons/${lessonId}/quiz/questions`, body)
      .then((r) => r.data),

  updateQuizQuestion: (questionId: number, body: TeacherQuizQuestionDto) =>
    api
      .put(`/api/TeacherDashboard/quiz/questions/${questionId}`, body)
      .then((r) => r.data),

  deleteQuizQuestion: (questionId: number) =>
    api
      .delete(`/api/TeacherDashboard/quiz/questions/${questionId}`)
      .then((r) => r.data),

  publishQuiz: (quizId: number) =>
    api
      .put(`/api/TeacherDashboard/quiz/${quizId}/publish`)
      .then((r) => r.data),

  changePassword: (body: ChangeTeacherPasswordDto) =>
    api.put("/api/TeacherDashboard/change-password", body).then((r) => r.data),

  updateProfile: (body: UpdateTeacherProfileDto) =>
    api.put("/api/TeacherDashboard/profile", body).then((r) => r.data),

  /* Lesson assets.
   *
   * Swagger carries two creation routes per kind and both are multipart:
   * `/videos/upload` (`Title` + `VideoFile`, both required) and `/videos`
   * (`Title` + `File` + an optional `DurationMinutes`, nothing required). The
   * `/upload` pair is the one used - it is the stricter contract and the only
   * one that names the part after what it holds. Same for files. */
  lessonVideos: (lessonId: number) =>
    api
      .get<TeacherLessonVideos>(
        `/api/TeacherDashboard/lessons/${lessonId}/videos`,
      )
      .then((r) => r.data),

  lessonFiles: (lessonId: number) =>
    api
      .get<TeacherLessonFiles>(`/api/TeacherDashboard/lessons/${lessonId}/files`)
      .then((r) => r.data),

  uploadLessonVideo: (lessonId: number, body: FormData) =>
    api
      .post(`/api/TeacherDashboard/lessons/${lessonId}/videos/upload`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),

  uploadLessonFile: (lessonId: number, body: FormData) =>
    api
      .post(`/api/TeacherDashboard/lessons/${lessonId}/files/upload`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),

  /**
   * Edit an uploaded asset in place.
   *
   * Multipart like the uploads, but every part is optional here: sending just
   * `Title` renames the asset and leaves the stored file alone, and attaching a
   * `File` replaces it. Two routes rather than one because the video variant
   * also carries `DurationMinutes`.
   */
  updateLessonVideo: (contentId: number, body: FormData) =>
    api
      .put(`/api/TeacherDashboard/lesson-contents/${contentId}/video`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),

  updateLessonFile: (contentId: number, body: FormData) =>
    api
      .put(`/api/TeacherDashboard/lesson-contents/${contentId}/file`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),

  deleteLessonContent: (contentId: number) =>
    api
      .delete(`/api/TeacherDashboard/lesson-contents/${contentId}`)
      .then((r) => r.data),
};
