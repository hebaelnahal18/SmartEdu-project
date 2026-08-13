import { api } from "@/api/client";
import type {
  AvailableQuizzes,
  Leaderboard,
  LearningPath,
  QuizDetails,
  RevisionCards,
  RevisionLists,
  StudentAssignmentDetail,
  StudentAssignments,
  StudentDashboard,
} from "@/api/types/student";
import type {
  CreateRevisionListDto,
  QuizSubmitDto,
} from "@/api/types/models";

/**
 * `/api/StudentDashboard/*`, `/api/StudentRevision/*` and the student-facing
 * `/api/Quizzes/*` routes.
 *
 * Every one of these resolves the student from the bearer token, so none of
 * them takes a student id - that is why the signatures look narrower than the
 * admin equivalents.
 */

/**
 * What the backend actually lets a student do to one of their own word lists.
 *
 * `/api/StudentRevision/lists` is `GET` and `POST`, and
 * `/api/StudentRevision/lists/{listId}/cards/{cardId}` is `POST` and `DELETE`.
 * There is **no** `PUT`/`PATCH` and **no** `DELETE` on `/lists/{listId}` - not
 * in the checked-in `swagger.json` and not in the spec the deployed API serves
 * today, which are byte-identical on these paths.
 *
 * So the list card's menu can offer "تعديل" and "حذف" as the design asks, but
 * it cannot wire them to anything. It says so on the item instead of opening a
 * form that could never be saved or a confirmation that could never delete.
 * Flip a flag here when the endpoint ships; nothing else needs to change.
 */
export const REVISION_LIST_SUPPORT = {
  create: true,
  /** No `PUT`/`PATCH /api/StudentRevision/lists/{listId}`. */
  rename: false,
  /** No `DELETE /api/StudentRevision/lists/{listId}`. */
  remove: false,
} as const;

export const studentService = {
  dashboard: () =>
    api
      .get<StudentDashboard>("/api/StudentDashboard/my-dashboard")
      .then((r) => r.data),

  learningPath: () =>
    api
      .get<LearningPath>("/api/StudentDashboard/learning-path")
      .then((r) => r.data),

  leaderboard: () =>
    api
      .get<Leaderboard>("/api/StudentDashboard/leaderboard")
      .then((r) => r.data),

  assignments: () =>
    api
      .get<StudentAssignments>("/api/StudentDashboard/my-assignments")
      .then((r) => r.data),

  assignment: (assignmentId: number) =>
    api
      .get<StudentAssignmentDetail>(
        `/api/StudentDashboard/assignments/${assignmentId}`,
      )
      .then((r) => r.data),

  /** Multipart: Swagger declares this as `multipart/form-data`. */
  submitAssignment: (assignmentId: number, body: FormData) =>
    api
      .post(`/api/StudentDashboard/assignments/${assignmentId}/submit`, body, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),

  deleteSubmission: (submissionId: number) =>
    api
      .delete(`/api/StudentDashboard/assignment-submissions/${submissionId}`)
      .then((r) => r.data),

  completeLesson: (lessonId: number) =>
    api
      .post(`/api/StudentDashboard/lessons/${lessonId}/complete`)
      .then((r) => r.data),

  /* --- Revision ---------------------------------------------------------- */

  /**
   * The deck, optionally narrowed to one course.
   *
   * `subjectId` and `lessonId` are the endpoint's own query parameters. They
   * are only sent when set, so the unfiltered call stays byte-identical to
   * what it was.
   */
  revisionCards: (params?: { subjectId?: number; lessonId?: number }) =>
    api
      .get<RevisionCards>("/api/StudentRevision/cards", {
        params: {
          subjectId: params?.subjectId,
          lessonId: params?.lessonId,
        },
      })
      .then((r) => r.data),

  saveCard: (cardId: number) =>
    api.post(`/api/StudentRevision/cards/${cardId}/save`).then((r) => r.data),

  unsaveCard: (cardId: number) =>
    api.delete(`/api/StudentRevision/cards/${cardId}/save`).then((r) => r.data),

  revisionLists: () =>
    api.get<RevisionLists>("/api/StudentRevision/lists").then((r) => r.data),


  createRevisionList: (body: CreateRevisionListDto) =>
    api.post("/api/StudentRevision/lists", body).then((r) => r.data),

  addCardToList: (listId: number, cardId: number) =>
    api
      .post(`/api/StudentRevision/lists/${listId}/cards/${cardId}`)
      .then((r) => r.data),

  removeCardFromList: (listId: number, cardId: number) =>
    api
      .delete(`/api/StudentRevision/lists/${listId}/cards/${cardId}`)
      .then((r) => r.data),

  /* --- Quizzes ----------------------------------------------------------- */

  availableQuizzes: () =>
    api
      .get<AvailableQuizzes>("/api/Quizzes/student/available")
      .then((r) => r.data),

  quizDetails: (quizId: number) =>
    api
      .get<QuizDetails>(`/api/Quizzes/student/details/${quizId}`)
      .then((r) => r.data),

  submitQuiz: (body: QuizSubmitDto) =>
    api.post("/api/Quizzes/submit", body).then((r) => r.data),
};
