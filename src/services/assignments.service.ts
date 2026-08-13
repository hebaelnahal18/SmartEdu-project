import { api } from "@/api/client";
import type { Assignment } from "@/api/types/models";

/**
 * `/api/Assignments/{id}` - one assignment's stored record.
 *
 * Its own service rather than a copy inside each portal's. The teacher's
 * assignments table and the admin's read different list endpoints, but a single
 * assignment is a single assignment: both edit the same row through the same
 * three routes, and two copies of them drifted apart the moment one gained a
 * fix the other did not. The list endpoints stay where they are - those really
 * are per-portal (`/TeacherDashboard/assignments` against
 * `/Assignments/admin-management`).
 *
 * `PUT` replaces the record rather than patching it, which is why `record` is
 * here at all: an edit form has to read the whole row before it can send one
 * back, or every field the form does not show is blanked.
 */
export const assignmentsService = {
  record: (id: number) =>
    api.get<Assignment>(`/api/Assignments/${id}`).then((r) => r.data),

  update: (id: number, body: Assignment) =>
    api.put(`/api/Assignments/${id}`, body).then((r) => r.data),

  remove: (id: number) =>
    api.delete(`/api/Assignments/${id}`).then((r) => r.data),
};
