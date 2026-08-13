import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { guardianService } from "@/services/guardian.service";
import { queryKeys } from "@/hooks/api/queryKeys";
import type { ApiError } from "@/api/interceptors/error";

type R<T extends (...a: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

/**
 * The guardian's children.
 *
 * Everything else on this portal needs a `studentId` from here, so the pages
 * read this first and pass the selected child down. `staleTime` is long: the
 * list of one's own children does not change during a session.
 */
export function useChildren() {
  return useQuery<R<typeof guardianService.children>, ApiError>({
    queryKey: queryKeys.guardian.children(),
    queryFn: guardianService.children,
    staleTime: 10 * 60_000,
  });
}

/**
 * One child's own record.
 *
 * Read for the date of birth, which no guardian endpoint reports. It is a
 * supplementary detail on a header that renders fine without it, so a failure
 * is never retried and never surfaced as an error - the field is simply
 * omitted. `staleTime: Infinity` because a date of birth does not change.
 */
export function useChildRecord(studentId: number | undefined) {
  return useQuery<R<typeof guardianService.childRecord>, ApiError>({
    queryKey: queryKeys.guardian.childRecord(studentId ?? 0),
    queryFn: () => guardianService.childRecord(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
    retry: false,
    staleTime: Infinity,
  });
}

export function useGuardianDashboard(studentId: number | undefined) {
  return useQuery<R<typeof guardianService.dashboard>, ApiError>({
    queryKey: queryKeys.guardian.dashboard(studentId ?? 0),
    queryFn: () => guardianService.dashboard(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

export function useGuardianAttendance(studentId: number | undefined) {
  return useQuery<R<typeof guardianService.attendance>, ApiError>({
    queryKey: queryKeys.guardian.attendance(studentId ?? 0),
    queryFn: () => guardianService.attendance(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

export function useGuardianGrades(studentId: number | undefined) {
  return useQuery<R<typeof guardianService.grades>, ApiError>({
    queryKey: queryKeys.guardian.grades(studentId ?? 0),
    queryFn: () => guardianService.grades(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

export function useGuardianAssignments(studentId: number | undefined) {
  return useQuery<R<typeof guardianService.assignments>, ApiError>({
    queryKey: queryKeys.guardian.assignments(studentId ?? 0),
    queryFn: () => guardianService.assignments(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

/**
 * One assignment in full: the teacher's notes, the four progress stages and
 * any attachments, none of which the list endpoint carries.
 */
export function useGuardianAssignmentDetail(assignmentId: number | undefined) {
  return useQuery<R<typeof guardianService.assignmentDetail>, ApiError>({
    queryKey: queryKeys.guardian.assignmentDetail(assignmentId ?? 0),
    queryFn: () => guardianService.assignmentDetail(assignmentId!),
    enabled: typeof assignmentId === "number" && assignmentId > 0,
  });
}

export function useGuardianExams(studentId: number | undefined) {
  return useQuery<R<typeof guardianService.exams>, ApiError>({
    queryKey: queryKeys.guardian.exams(studentId ?? 0),
    queryFn: () => guardianService.exams(studentId!),
    enabled: typeof studentId === "number" && studentId > 0,
  });
}

export function useGuardianAnnouncements() {
  return useQuery<R<typeof guardianService.announcements>, ApiError>({
    queryKey: queryKeys.guardian.announcements(),
    queryFn: guardianService.announcements,
  });
}

export function useGuardianSettings() {
  return useQuery<R<typeof guardianService.settings>, ApiError>({
    queryKey: queryKeys.guardian.settings(),
    queryFn: guardianService.settings,
  });
}

/* Both mutations name `ApiError` explicitly. Without it React Query infers the
   error as a plain `Error`, and the normalised `status` / `fields` the
   interceptor attaches - the whole point of having one error type - are
   invisible to the forms that need them. */
export function useUpdateGuardianProfile() {
  const qc = useQueryClient();
  return useMutation<
    R<typeof guardianService.updateProfile>,
    ApiError,
    Parameters<typeof guardianService.updateProfile>[0]
  >({
    mutationFn: guardianService.updateProfile,
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.guardian.settings() }),
  });
}

export function useChangeGuardianPassword() {
  return useMutation<
    R<typeof guardianService.changePassword>,
    ApiError,
    Parameters<typeof guardianService.changePassword>[0]
  >({ mutationFn: guardianService.changePassword });
}
