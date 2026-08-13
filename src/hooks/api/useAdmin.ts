import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService, type AdminListFilters } from "@/services/admin.service";
import { queryKeys } from "@/hooks/api/queryKeys";
import type { ApiError } from "@/api/interceptors/error";
import type {
  GuardianUpdateDto,
  StudentDto,
  Teacher,
} from "@/api/types/models";

type R<T extends (...a: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

/* Every mutation below names `ApiError` explicitly. Left to inference React
   Query types the error as a plain `Error`, so the normalised `status` and
   `fields` the interceptor attaches - the reason there is one error type at
   all - are invisible to the screens that need to report them. */

/* --- Dashboard ----------------------------------------------------------- */

export function useAdminSummary() {
  return useQuery<R<typeof adminService.summary>, ApiError>({
    queryKey: queryKeys.admin.summary(),
    queryFn: adminService.summary,
  });
}

/* --- People -------------------------------------------------------------- */

export function useAdminStudents(filters: AdminListFilters = {}) {
  return useQuery<R<typeof adminService.students>, ApiError>({
    queryKey: queryKeys.admin.students.list(filters),
    queryFn: () => adminService.students(filters),
  });
}

export function useAdminTeachers(filters: AdminListFilters = {}) {
  return useQuery<R<typeof adminService.teachers>, ApiError>({
    queryKey: queryKeys.admin.teachers.list(filters),
    queryFn: () => adminService.teachers(filters),
  });
}

/**
 * The guardian list.
 *
 * `/api/Guardians` rather than an `admin-management` view - see the service.
 * The response is undocumented, so nothing downstream may assume it is an
 * array; the screen checks before it reads.
 */
export function useAdminGuardians() {
  return useQuery<R<typeof adminService.guardians>, ApiError>({
    queryKey: queryKeys.admin.guardians.list(),
    queryFn: adminService.guardians,
  });
}

/**
 * The school's classes.
 *
 * Only the creation forms need it, so it is fetched when one opens - `enabled`
 * rather than on every page load - and held for the session: a class list does
 * not change while an admin is filling in a form.
 */
export function useSchoolClasses(enabled = true) {
  return useQuery<R<typeof adminService.schoolClasses>, ApiError>({
    queryKey: queryKeys.admin.schoolClasses(),
    queryFn: adminService.schoolClasses,
    enabled,
    staleTime: 10 * 60_000,
  });
}

/* Creation. Each invalidates its own list prefix - `all()`, not one filter set,
   so a new record appears whatever the screen is currently filtered to - plus
   the dashboard summary, which counts these people. */

export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.createStudent>,
    ApiError,
    Parameters<typeof adminService.createStudent>[0]
  >({
    mutationFn: adminService.createStudent,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.students.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useCreateTeacher() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.createTeacher>,
    ApiError,
    Parameters<typeof adminService.createTeacher>[0]
  >({
    mutationFn: adminService.createTeacher,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.teachers.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useCreateGuardian() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.createGuardian>,
    ApiError,
    Parameters<typeof adminService.createGuardian>[0]
  >({
    mutationFn: adminService.createGuardian,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.guardians.all() });
      // A guardian is created with students attached, which changes their rows.
      void qc.invalidateQueries({ queryKey: queryKeys.admin.students.all() });
    },
  });
}

/* Edits and removals. Same prefix rule as creation: `all()` rather than one
   filter set, so a changed record is correct on whatever the screen is
   currently filtered to. */

/**
 * The stored entity behind a row, for its edit form to seed from.
 *
 * Gated on an id so the table requests nothing until a row is being edited, and
 * never refetched while the form is open - a refresh mid-edit would only race
 * the fields the admin has already changed.
 */
export function useAdminStudentRecord(id: number | undefined) {
  return useQuery<R<typeof adminService.student>, ApiError>({
    queryKey: queryKeys.admin.students.record(id ?? 0),
    queryFn: () => adminService.student(id!),
    enabled: typeof id === "number" && id > 0,
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function useUpdateStudent() {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, { id: number; body: StudentDto }>({
    mutationFn: ({ id, body }) => adminService.updateStudent(id, body),
    onSuccess: (_data, { id }) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.admin.students.all() }),
        qc.invalidateQueries({ queryKey: queryKeys.admin.students.record(id) }),
      ]),
  });
}

export function useAdminTeacherRecord(id: number | undefined) {
  return useQuery<R<typeof adminService.teacher>, ApiError>({
    queryKey: queryKeys.admin.teachers.record(id ?? 0),
    queryFn: () => adminService.teacher(id!),
    enabled: typeof id === "number" && id > 0,
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function useUpdateTeacher() {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, { id: number; body: Teacher }>({
    mutationFn: ({ id, body }) => adminService.updateTeacher(id, body),
    onSuccess: (_data, { id }) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.admin.teachers.all() }),
        qc.invalidateQueries({ queryKey: queryKeys.admin.teachers.record(id) }),
      ]),
  });
}

export function useUpdateGuardian() {
  const qc = useQueryClient();
  return useMutation<
    unknown,
    ApiError,
    { id: number; body: GuardianUpdateDto }
  >({
    mutationFn: ({ id, body }) => adminService.updateGuardian(id, body),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.admin.guardians.all() }),
  });
}

export function useDeleteGuardian() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.deleteGuardian>,
    ApiError,
    Parameters<typeof adminService.deleteGuardian>[0]
  >({
    mutationFn: adminService.deleteGuardian,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.guardians.all() });
      /* Students carry the guardian they belong to, so removing one changes
         their rows - the same reason creation invalidates them. */
      void qc.invalidateQueries({ queryKey: queryKeys.admin.students.all() });
    },
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.deleteStudent>,
    ApiError,
    Parameters<typeof adminService.deleteStudent>[0]
  >({
    mutationFn: adminService.deleteStudent,
    onSuccess: () => {
      // Every students query, whatever its filters - hence the prefix.
      void qc.invalidateQueries({ queryKey: queryKeys.admin.students.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useDeleteTeacher() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.deleteTeacher>,
    ApiError,
    Parameters<typeof adminService.deleteTeacher>[0]
  >({
    mutationFn: adminService.deleteTeacher,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.teachers.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

/* --- Content ------------------------------------------------------------- */

export function useAdminLessons(filters: AdminListFilters = {}) {
  return useQuery<R<typeof adminService.lessons>, ApiError>({
    queryKey: queryKeys.admin.lessons.list(filters),
    queryFn: () => adminService.lessons(filters),
  });
}

export function useAdminQuizzes(filters: AdminListFilters = {}) {
  return useQuery<R<typeof adminService.quizzes>, ApiError>({
    queryKey: queryKeys.admin.quizzes.list(filters),
    queryFn: () => adminService.quizzes(filters),
  });
}

export function useAdminAssignments(filters: AdminListFilters = {}) {
  return useQuery<R<typeof adminService.assignments>, ApiError>({
    queryKey: queryKeys.admin.assignments.list(filters),
    queryFn: () => adminService.assignments(filters),
  });
}

export function useDeleteLesson() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.deleteLesson>,
    ApiError,
    Parameters<typeof adminService.deleteLesson>[0]
  >({
    mutationFn: adminService.deleteLesson,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.lessons.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useDeleteQuiz() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.deleteQuiz>,
    ApiError,
    Parameters<typeof adminService.deleteQuiz>[0]
  >({
    mutationFn: adminService.deleteQuiz,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.quizzes.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useCreateQuiz() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.createQuiz>,
    ApiError,
    Parameters<typeof adminService.createQuiz>[0]
  >({
    mutationFn: adminService.createQuiz,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.quizzes.all() });
      // The dashboard counts quizzes.
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

/** A question added to an existing quiz changes that quiz's question count. */
export function useAddQuizQuestion() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.addQuizQuestion>,
    ApiError,
    Parameters<typeof adminService.addQuizQuestion>[0]
  >({
    mutationFn: adminService.addQuizQuestion,
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.admin.quizzes.all() }),
  });
}

/* Deleting and editing one assignment are in `useAssignments` - the teacher
   portal drives the same routes and both tables have to refresh. */

/* --- Reports ------------------------------------------------------------- */

export function useAdminReports() {
  return useQuery<R<typeof adminService.reports>, ApiError>({
    queryKey: queryKeys.admin.reports(),
    queryFn: adminService.reports,
  });
}

export function useSubjectSuccessRates() {
  return useQuery<R<typeof adminService.subjectSuccessRates>, ApiError>({
    queryKey: queryKeys.admin.subjectSuccessRates(),
    queryFn: adminService.subjectSuccessRates,
  });
}

export function useLevelDistribution() {
  return useQuery<R<typeof adminService.levelDistribution>, ApiError>({
    queryKey: queryKeys.admin.levelDistribution(),
    queryFn: adminService.levelDistribution,
  });
}

/* --- Announcements and notifications ------------------------------------- */

export function useAdminAnnouncements() {
  return useQuery<R<typeof adminService.announcements>, ApiError>({
    queryKey: queryKeys.admin.announcements(),
    queryFn: adminService.announcements,
  });
}

export function useCreateAnnouncement() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.createAnnouncement>,
    ApiError,
    Parameters<typeof adminService.createAnnouncement>[0]
  >({
    mutationFn: adminService.createAnnouncement,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.announcements() });
      // The dashboard shows the latest few.
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useDeleteAnnouncement() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.deleteAnnouncement>,
    ApiError,
    Parameters<typeof adminService.deleteAnnouncement>[0]
  >({
    mutationFn: adminService.deleteAnnouncement,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.announcements() });
      void qc.invalidateQueries({ queryKey: queryKeys.admin.summary() });
    },
  });
}

export function useAdminNotifications() {
  return useQuery<R<typeof adminService.notifications>, ApiError>({
    queryKey: queryKeys.admin.notifications(),
    queryFn: adminService.notifications,
  });
}

export function useSendNotification() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.sendNotification>,
    ApiError,
    Parameters<typeof adminService.sendNotification>[0]
  >({
    mutationFn: adminService.sendNotification,
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.admin.notifications() }),
  });
}

/* --- Settings ------------------------------------------------------------ */

export function useAdminProfile() {
  return useQuery<R<typeof adminService.profile>, ApiError>({
    queryKey: queryKeys.admin.profile(),
    queryFn: adminService.profile,
  });
}

export function useSiteSettings() {
  return useQuery<R<typeof adminService.site>, ApiError>({
    queryKey: queryKeys.admin.site(),
    queryFn: adminService.site,
  });
}

export function useUpdateSiteSettings() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.updateSite>,
    ApiError,
    Parameters<typeof adminService.updateSite>[0]
  >({
    mutationFn: adminService.updateSite,
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.admin.site() }),
  });
}

export function useUpdateAdminProfile() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof adminService.updateProfile>,
    ApiError,
    Parameters<typeof adminService.updateProfile>[0]
  >({
    mutationFn: adminService.updateProfile,
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.admin.profile() }),
  });
}

export function useChangeAdminPassword() {
  return useMutation({ mutationFn: adminService.changePassword });
}
