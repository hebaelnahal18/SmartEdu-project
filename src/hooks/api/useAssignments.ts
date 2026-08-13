import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { assignmentsService } from "@/services/assignments.service";
import { queryKeys } from "@/hooks/api/queryKeys";
import type { ApiError } from "@/api/interceptors/error";
import type { Assignment } from "@/api/types/models";

type R<T extends (...a: never[]) => Promise<unknown>> = Awaited<ReturnType<T>>;

/**
 * One assignment, read and written from either portal.
 *
 * Editing or deleting an assignment changes it for everyone who can see it, so
 * every mutation here invalidates **both** assignment tables rather than the
 * one the admin or teacher happens to be looking at. An admin who deletes a row
 * and then opens the teacher portal must not be shown the record they just
 * destroyed, and React Query has no idea the two lists describe the same
 * things unless it is told.
 */
function invalidateBothTables(qc: ReturnType<typeof useQueryClient>) {
  return [
    qc.invalidateQueries({ queryKey: queryKeys.teacher.assignments.all() }),
    qc.invalidateQueries({ queryKey: queryKeys.admin.assignments.all() }),
  ];
}

/**
 * The stored record behind a row, for an edit form to seed from.
 *
 * Gated on an id so a table requests nothing until a row is actually being
 * edited, and never refetched while the form is open - a refresh mid-edit would
 * only race the fields already changed.
 */
export function useAssignmentRecord(id: number | undefined) {
  return useQuery<R<typeof assignmentsService.record>, ApiError>({
    queryKey: queryKeys.shared.assignment(id ?? 0),
    queryFn: () => assignmentsService.record(id!),
    enabled: typeof id === "number" && id > 0,
    staleTime: Infinity,
    gcTime: 0,
  });
}

export function useUpdateAssignment() {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, { id: number; body: Assignment }>({
    mutationFn: ({ id, body }) => assignmentsService.update(id, body),
    onSuccess: (_data, { id }) =>
      Promise.all([
        ...invalidateBothTables(qc),
        qc.invalidateQueries({ queryKey: queryKeys.shared.assignment(id) }),
        // The due date may have moved, and the teacher's calendar dates by it.
        qc.invalidateQueries({ queryKey: queryKeys.teacher.calendar.all() }),
      ]),
  });
}

export function useDeleteAssignment() {
  const qc = useQueryClient();
  return useMutation<unknown, ApiError, number>({
    mutationFn: assignmentsService.remove,
    onSuccess: () =>
      Promise.all([
        ...invalidateBothTables(qc),
        // Both dashboards count assignments in their own summary.
        qc.invalidateQueries({ queryKey: queryKeys.teacher.home() }),
        qc.invalidateQueries({ queryKey: queryKeys.teacher.calendar.all() }),
        qc.invalidateQueries({ queryKey: queryKeys.admin.summary() }),
      ]),
  });
}
