import { api } from "@/api/client";
import { ApiError } from "@/api/interceptors/error";
import type {
  GuardianAnnouncements,
  GuardianAssignmentDetail,
  GuardianAssignments,
  GuardianAttendance,
  GuardianChild,
  GuardianDashboard,
  GuardianExams,
  GuardianGrades,
  GuardianSettings,
  StudentRecord,
} from "@/api/types/guardian";
import type {
  ChangeGuardianPasswordDto,
  UpdateGuardianProfileDto,
} from "@/api/types/models";

/**
 * `PUT /change-password` refuses with a 400 whose body is a bare English
 * sentence - "Current password is incorrect.", "New password and confirmation
 * password do not match." The error interceptor routes bare text to `detail`
 * (it is written for developers, not parents) and shows the generic 400 copy,
 * so a parent who mistyped their current password was told only that "the data
 * sent is incorrect" and had no way to learn which field was wrong.
 *
 * The reasons that are worth acting on are translated here, and the field they
 * belong to is attached so the form can mark it. Anything unrecognised keeps
 * the generic message rather than leaking English onto an Arabic screen - the
 * same approach `auth.service` takes for the password-reset routes.
 */
const PASSWORD_REFUSALS: {
  match: string;
  field: "currentPassword" | "newPassword" | "confirmPassword";
  message: string;
}[] = [
  {
    match: "current password is incorrect",
    field: "currentPassword",
    message: "كلمة المرور الحالية غير صحيحة",
  },
  {
    match: "do not match",
    field: "confirmPassword",
    message: "كلمتا المرور غير متطابقتين",
  },
  {
    match: "password must",
    field: "newPassword",
    message: "كلمة المرور الجديدة لا تحقق الشروط المطلوبة",
  },
];

function translatePasswordRefusal(error: unknown): never {
  if (error instanceof ApiError && error.status === 400) {
    const detail = (error.detail ?? "").toLowerCase();
    const known = PASSWORD_REFUSALS.find((r) => detail.includes(r.match));
    if (known) {
      throw new ApiError({
        status: error.status,
        message: known.message,
        detail: error.detail,
        fields: { [known.field]: known.message },
      });
    }
  }
  throw error;
}

/**
 * `/api/GuardianDashboard/*`.
 *
 * The guardian is resolved from the bearer token, but the *student* is not -
 * a guardian can have several children, so every per-student endpoint takes a
 * `studentId` and 404s for one that is not linked to them.
 */
export const guardianService = {
  children: () =>
    api
      .get<GuardianChild[]>("/api/GuardianDashboard/children")
      .then((r) => r.data),

  /**
   * One child's own record, for the fields `/children` does not carry.
   *
   * Not a `/GuardianDashboard/*` route - there is no guardian-scoped endpoint
   * that reports a date of birth - so this is the shared `Students` controller,
   * called with the guardian's own token for a `studentId` that came out of
   * `/children`. It is treated as optional everywhere it is used: a guardian
   * refused this record must not take the header down with it.
   */
  childRecord: (studentId: number) =>
    api.get<StudentRecord>(`/api/Students/${studentId}`).then((r) => r.data),

  dashboard: (studentId: number) =>
    api
      .get<GuardianDashboard>(`/api/GuardianDashboard/dashboard/${studentId}`)
      .then((r) => r.data),

  attendance: (studentId: number) =>
    api
      .get<GuardianAttendance>(`/api/GuardianDashboard/attendance/${studentId}`)
      .then((r) => r.data),

  grades: (studentId: number) =>
    api
      .get<GuardianGrades>(`/api/GuardianDashboard/grades/${studentId}`)
      .then((r) => r.data),

  assignments: (studentId: number) =>
    api
      .get<GuardianAssignments>(
        `/api/GuardianDashboard/assignments/${studentId}`,
      )
      .then((r) => r.data),

  assignmentDetail: (assignmentId: number) =>
    api
      .get<GuardianAssignmentDetail>(`/api/GuardianDashboard/assignments/details/${assignmentId}`)
      .then((r) => r.data),

  exams: (studentId: number) =>
    api
      .get<GuardianExams>(`/api/GuardianDashboard/exams/${studentId}`)
      .then((r) => r.data),

  announcements: () =>
    api
      .get<GuardianAnnouncements>("/api/GuardianDashboard/announcements")
      .then((r) => r.data),

  settings: () =>
    api
      .get<GuardianSettings>("/api/GuardianDashboard/settings")
      .then((r) => r.data),

  updateProfile: (body: UpdateGuardianProfileDto) =>
    api.put("/api/GuardianDashboard/profile", body).then((r) => r.data),

  changePassword: (body: ChangeGuardianPasswordDto) =>
    api
      .put("/api/GuardianDashboard/change-password", body)
      .then((r) => r.data)
      .catch(translatePasswordRefusal),
};
