import { api } from "@/api/client";
import type {
  AdminAnnouncements,
  AdminAssignments,
  AdminLessons,
  AdminNotifications,
  AdminProfile,
  AdminQuizzes,
  AdminReports,
  AdminStudents,
  AdminSummary,
  AdminTeachers,
  GuardianRow,
  LevelDistribution,
  SiteSettings,
  SubjectSuccessRates,
} from "@/api/types/admin";
import type {
  ChangeAdminPasswordDto,
  CreateAdminAnnouncementDto,
  GuardianCreateDto,
  GuardianUpdateDto,
  QuestionCreateDto,
  QuizCreateDto,
  SchoolClass,
  SendAdminNotificationDto,
  SiteSettingsDto,
  Student,
  StudentDto,
  Teacher,
  TeacherCreateDto,
  UpdateAdminProfileDto,
} from "@/api/types/models";

/**
 * The admin portal's endpoints.
 *
 * Unlike the other portals these are spread across several controllers -
 * `AdminDashboard`, `AdminReports`, `AdminSettings`, plus the `*-management`
 * views on the shared `Students` / `Teachers` / `Guardians` / `Lessons` /
 * `Quizzes` / `Assignments` controllers - so they are grouped by screen here
 * rather than by controller.
 *
 * The list endpoints take optional filters as query parameters, passed
 * through verbatim so a screen can filter server-side.
 */
export interface AdminListFilters {
  search?: string;
  schoolClassId?: number;
  subjectId?: number;
  teacherId?: number;
  status?: string;
  riskStatus?: string;
}

export const adminService = {
  /* --- Dashboard --------------------------------------------------------- */

  summary: () =>
    api.get<AdminSummary>("/api/AdminDashboard/summary").then((r) => r.data),

  /* --- People ------------------------------------------------------------ */

  students: (params: AdminListFilters = {}) =>
    api
      .get<AdminStudents>("/api/Students/admin-management", { params })
      .then((r) => r.data),

  createStudent: (body: StudentDto) =>
    api.post("/api/Students", body).then((r) => r.data),

  /**
   * One student's stored record, for the edit form to seed from.
   *
   * The `admin-management` row does not carry `dateOfBirth` or `guardianId`,
   * and `StudentDto` requires the first and would clear the second - `PUT`
   * replaces the record rather than patching it. So the edit reads the record
   * itself, which is the only place both fields are reported.
   */
  student: (id: number) =>
    api.get<Student>(`/api/Students/${id}`).then((r) => r.data),

  updateStudent: (id: number, body: StudentDto) =>
    api.put(`/api/Students/${id}`, body).then((r) => r.data),

  deleteStudent: (id: number) =>
    api.delete(`/api/Students/${id}`).then((r) => r.data),

  teachers: (params: AdminListFilters = {}) =>
    api
      .get<AdminTeachers>("/api/Teachers/admin-management", { params })
      .then((r) => r.data),

  createTeacher: (body: TeacherCreateDto) =>
    api.post("/api/Teachers", body).then((r) => r.data),

  /**
   * One teacher's stored record.
   *
   * `PUT /api/Teachers/{id}` takes the whole `Teacher` entity - `id`,
   * `createdAt` and `appUserId` included - rather than an update DTO, so an
   * edit reads the record first and lays its changes over it. The
   * `admin-management` row reports neither `appUserId` nor the entity's own
   * `id` shape, and sending them absent would blank the account link.
   */
  teacher: (id: number) =>
    api.get<Teacher>(`/api/Teachers/${id}`).then((r) => r.data),

  updateTeacher: (id: number, body: Teacher) =>
    api.put(`/api/Teachers/${id}`, body).then((r) => r.data),

  deleteTeacher: (id: number) =>
    api.delete(`/api/Teachers/${id}`).then((r) => r.data),

  /**
   * Guardians.
   *
   * The bare `/api/Guardians` collection rather than the `admin-management`
   * view its neighbours use: that one is undocumented, and this is the route
   * the spec actually describes. It declares no response schema either - the
   * `Teachers` and `Students` collections publish an array schema and this one
   * does not - so `GuardianRow` is typed off `GuardianCreateDto` plus the
   * identity fields every entity in this API carries, and every field on it is
   * optional. The screen guards the array shape as well; nothing here assumes
   * a body it has not been shown.
   */
  guardians: () =>
    api.get<GuardianRow[]>("/api/Guardians").then((r) => r.data),

  createGuardian: (body: GuardianCreateDto) =>
    api.post("/api/Guardians", body).then((r) => r.data),

  /**
   * `GuardianUpdateDto`, not `GuardianCreateDto`: the update body carries no
   * `identifier` and no `studentIds`. The login identifier is fixed once the
   * account exists, and the children linked to it are not editable through this
   * route - the spec offers no endpoint that re-links them.
   */
  updateGuardian: (id: number, body: GuardianUpdateDto) =>
    api.put(`/api/Guardians/${id}`, body).then((r) => r.data),

  deleteGuardian: (id: number) =>
    api.delete(`/api/Guardians/${id}`).then((r) => r.data),

  /**
   * The school's classes, for the `schoolClassId` the creation forms take.
   *
   * One of the few endpoints in this API that publishes a real response schema
   * (`SchoolClass[]`), so the option list is the school's own rather than a
   * hand-kept table of grades.
   */
  schoolClasses: () =>
    api.get<SchoolClass[]>("/api/SchoolClasses").then((r) => r.data),

  /* --- Content ----------------------------------------------------------- */

  lessons: (params: AdminListFilters = {}) =>
    api
      .get<AdminLessons>("/api/Lessons/admin-management", { params })
      .then((r) => r.data),

  deleteLesson: (id: number) =>
    api.delete(`/api/Lessons/${id}`).then((r) => r.data),

  quizzes: (params: AdminListFilters = {}) =>
    api
      .get<AdminQuizzes>("/api/Quizzes/admin-management", { params })
      .then((r) => r.data),

  /**
   * Create a quiz - `POST /api/Quizzes`, body `QuizCreateDto`.
   *
   * The lesson is the only link the DTO carries, so a quiz is authored against
   * a lesson rather than a class. Questions are added afterwards through
   * `addQuizQuestion`: the create response declares no schema, so the new
   * quiz's id is not knowable from it and the two cannot be one flow.
   */
  createQuiz: (body: QuizCreateDto) =>
    api.post("/api/Quizzes", body).then((r) => r.data),

  /**
   * Add a question to an existing quiz - `POST /api/Quizzes/question`.
   *
   * Answers are a separate route (`POST /api/Quizzes/answer`, keyed by the
   * question id this call does not report), so a question created here has no
   * options yet. The teacher's quiz builder is where they are filled in - it
   * drives the `/TeacherDashboard` routes, which take question and answers
   * together.
   */
  addQuizQuestion: (body: QuestionCreateDto) =>
    api.post("/api/Quizzes/question", body).then((r) => r.data),

  deleteQuiz: (id: number) =>
    api.delete(`/api/Quizzes/${id}`).then((r) => r.data),

  assignments: (params: AdminListFilters = {}) =>
    api
      .get<AdminAssignments>("/api/Assignments/admin-management", { params })
      .then((r) => r.data),

  /* Deleting and editing one assignment live in `assignments.service` - the
     teacher portal drives the same routes. */

  /* --- Reports ----------------------------------------------------------- */

  reports: () =>
    api.get<AdminReports>("/api/AdminReports/summary").then((r) => r.data),

  subjectSuccessRates: () =>
    api
      .get<SubjectSuccessRates>("/api/AdminReports/subject-success-rates")
      .then((r) => r.data),

  levelDistribution: () =>
    api
      .get<LevelDistribution>("/api/AdminReports/student-level-distribution")
      .then((r) => r.data),

  /* --- Announcements and notifications ----------------------------------- */

  announcements: () =>
    api
      .get<AdminAnnouncements>("/api/AdminAnnouncements")
      .then((r) => r.data),

  createAnnouncement: (body: CreateAdminAnnouncementDto) =>
    api.post("/api/AdminAnnouncements", body).then((r) => r.data),

  deleteAnnouncement: (id: number) =>
    api.delete(`/api/AdminAnnouncements/${id}`).then((r) => r.data),

  notifications: () =>
    api
      .get<AdminNotifications>("/api/AdminNotifications")
      .then((r) => r.data),

  sendNotification: (body: SendAdminNotificationDto) =>
    api.post("/api/AdminNotifications/send", body).then((r) => r.data),

  /* --- Settings ---------------------------------------------------------- */

  profile: () =>
    api.get<AdminProfile>("/api/AdminSettings/profile").then((r) => r.data),

  updateProfile: (body: UpdateAdminProfileDto) =>
    api.put("/api/AdminSettings/profile", body).then((r) => r.data),

  changePassword: (body: ChangeAdminPasswordDto) =>
    api.put("/api/AdminSettings/password", body).then((r) => r.data),

  site: () =>
    api.get<SiteSettings>("/api/AdminSettings/site").then((r) => r.data),

  updateSite: (body: SiteSettingsDto) =>
    api.put("/api/AdminSettings/site", body).then((r) => r.data),
};
