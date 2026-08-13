import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { studentService } from "@/services/student.service";
import {
  IS_LOCAL_LEARNING,
  learningRepository,
} from "@/portals/student/learning/repository";
import { queryKeys } from "@/hooks/api/queryKeys";
import type { ApiError } from "@/api/interceptors/error";
import type { RevisionCards, RevisionLists } from "@/api/types/student";

/**
 * Student portal data.
 *
 * Read hooks are thin wrappers - the service owns the URL, the key factory
 * owns the cache identity, and the component owns the rendering. Mutations
 * invalidate the queries whose data they actually change, rather than clearing
 * the whole portal, so a submitted assignment does not refetch the leaderboard.
 */

export function useStudentDashboard() {
  return useQuery<Awaited<ReturnType<typeof studentService.dashboard>>, ApiError>({
    queryKey: queryKeys.student.dashboard(),
    queryFn: studentService.dashboard,
  });
}

/**
 * The learning path.
 *
 * Reads through `learningRepository` rather than calling the service directly.
 * For the presentation that repository is the local demo one - the catalogue
 * plus `localStorage` - and flipping `LEARNING_SOURCE` back to `"api"` puts
 * this on `/api/StudentDashboard/learning-path` again without touching this
 * hook, its key, or any of the nine screens that read it.
 *
 * `staleTime: Infinity` because the local source only ever changes through the
 * mutations below, which invalidate it. Without this every remount refetches
 * something that cannot have changed on its own.
 */
export function useLearningPath() {
  return useQuery<Awaited<ReturnType<typeof learningRepository.learningPath>>, ApiError>({
    queryKey: queryKeys.student.learningPath(),
    queryFn: () => learningRepository.learningPath(),
    staleTime: IS_LOCAL_LEARNING ? Infinity : 0,
  });
}

/**
 * One lesson's content.
 *
 * The Learning-side counterpart of `useLessonDetails` in `useShared`, which is
 * left as it is for anything reading a *real* lesson. In demo mode the lesson
 * being opened is a catalogue lesson, and the backend has never heard of its
 * id, so it has to resolve locally.
 */
export function useLearningLesson(lessonId: number | undefined) {
  return useQuery<Awaited<ReturnType<typeof learningRepository.lesson>>, ApiError>({
    queryKey: queryKeys.student.lesson(lessonId ?? 0),
    queryFn: () => learningRepository.lesson(lessonId!),
    enabled: typeof lessonId === "number" && lessonId > 0,
    staleTime: IS_LOCAL_LEARNING ? Infinity : 0,
  });
}

export function useLeaderboard() {
  return useQuery<Awaited<ReturnType<typeof studentService.leaderboard>>, ApiError>({
    queryKey: queryKeys.student.leaderboard(),
    queryFn: studentService.leaderboard,
  });
}

export function useStudentAssignments() {
  return useQuery<Awaited<ReturnType<typeof studentService.assignments>>, ApiError>({
    queryKey: queryKeys.student.assignments(),
    queryFn: studentService.assignments,
  });
}

export function useStudentAssignment(assignmentId: number | undefined) {
  return useQuery<Awaited<ReturnType<typeof studentService.assignment>>, ApiError>({
    queryKey: queryKeys.student.assignment(assignmentId ?? 0),
    queryFn: () => studentService.assignment(assignmentId!),
    enabled: typeof assignmentId === "number" && assignmentId > 0,
  });
}

export function useSubmitAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: FormData }) =>
      studentService.submitAssignment(id, body),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.student.assignment(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.student.assignments() });
      // Submitting counts toward completion, which the dashboard tallies.
      void qc.invalidateQueries({ queryKey: queryKeys.student.dashboard() });
    },
  });
}

/**
 * Finish a lesson.
 *
 * Goes through the repository, so in demo mode this writes the completion to
 * `localStorage` and makes **no request at all** - the real backend does not
 * have these lessons and must not be posted to. Invalidating the path is what
 * re-derives locking, the current lesson and both progress figures, so every
 * Learning screen updates the moment this settles.
 *
 * The dashboard and leaderboard are only refreshed when the backend is the
 * source: a local completion awards no XP server-side, so refetching them
 * would be two requests that cannot return anything new.
 */
export function useCompleteLesson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (lessonId: number) => learningRepository.completeLesson(lessonId),
    onSuccess: (_data, lessonId) => {
      void qc.invalidateQueries({ queryKey: queryKeys.student.learningPath() });
      void qc.invalidateQueries({ queryKey: queryKeys.student.lesson(lessonId) });

      if (!IS_LOCAL_LEARNING) {
        // `/details` reports how many of the cohort have finished it.
        void qc.invalidateQueries({ queryKey: queryKeys.shared.lesson(lessonId) });
        void qc.invalidateQueries({ queryKey: queryKeys.student.dashboard() });
        // Completing a lesson awards XP, which reorders the leaderboard.
        void qc.invalidateQueries({ queryKey: queryKeys.student.leaderboard() });
      }
    },
  });
}

/* --- Revision ------------------------------------------------------------ */

/**
 * The revision deck, for the whole account or for one course.
 *
 * `subjectId` goes to the endpoint *and* into the key, so switching courses
 * fetches and renders that course's cards rather than serving the previous
 * one's from a shared cache entry.
 */
export function useRevisionCards(subjectId?: number, enabled = true) {
  const filtered = typeof subjectId === "number" && Number.isFinite(subjectId);
  return useQuery<Awaited<ReturnType<typeof studentService.revisionCards>>, ApiError>({
    queryKey: queryKeys.student.revisionCards.list(
      filtered ? subjectId : undefined,
    ),
    queryFn: () =>
      studentService.revisionCards(filtered ? { subjectId } : undefined),
    /**
     * A caller that has no deck to ask for has to be able to say so.
     *
     * Omitting `subjectId` is not that: it is a legitimate request for the
     * *whole account's* deck, which is what the review tab opens. So a screen
     * that passed `undefined` meaning "do not fetch" still fetched - and on the
     * course screen, where the demo catalogue's subject ids mean nothing to
     * this endpoint, that request came back 400 and put a failure panel under
     * the lessons.
     */
    enabled,
  });
}

export function useRevisionLists() {
  return useQuery<Awaited<ReturnType<typeof studentService.revisionLists>>, ApiError>({
    queryKey: queryKeys.student.revisionLists(),
    queryFn: studentService.revisionLists,
  });
}

/**
 * The bookmark on a revision card.
 *
 * Applied optimistically: the bookmark is a direct manipulation of something
 * already on screen, and leaving it in its old state until a round trip
 * finishes reads as an unresponsive control - people press it again. The cache
 * is flipped first, restored if the request fails, and reconciled against the
 * server either way.
 */
export function useToggleSavedCard() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, saved }: { cardId: number; saved: boolean }) =>
      saved
        ? studentService.unsaveCard(cardId)
        : studentService.saveCard(cardId),

    onMutate: async ({ cardId, saved }) => {
      /* Every cached deck at once, not one key: the same card appears in the
         unfiltered deck and in its own course's, so flipping a single entry
         left the other showing the old bookmark. */
      const key = queryKeys.student.revisionCards.all();
      // An in-flight refetch would otherwise land on top of the edit.
      await qc.cancelQueries({ queryKey: key });

      const previous = qc.getQueriesData<RevisionCards>({ queryKey: key });
      qc.setQueriesData<RevisionCards>({ queryKey: key }, (current) =>
        current
          ? {
              ...current,
              cards: current.cards.map((card) =>
                card.cardId === cardId ? { ...card, isSaved: !saved } : card,
              ),
            }
          : current,
      );
      return { previous };
    },

    onError: (_error, _vars, context) => {
      for (const [key, data] of context?.previous ?? []) {
        qc.setQueryData(key, data);
      }
    },

    // Whether it worked or not, the server is the authority on the final state.
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.student.savedCards() });
      void qc.invalidateQueries({
        queryKey: queryKeys.student.revisionCards.all(),
      });
    },
  });
}

/** File a card into one of the student's own lists. */
export function useAddCardToList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, cardId }: { listId: number; cardId: number }) =>
      studentService.addCardToList(listId, cardId),
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.student.revisionLists() }),
  });
}

/**
 * Take a card out of one list.
 *
 * Not the same as unsaving it: `DELETE /cards/{id}/save` drops the card from
 * the student's saved set entirely, while this only removes it from the list
 * it is being viewed in.
 */
export function useRemoveCardFromList() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ listId, cardId }: { listId: number; cardId: number }) =>
      studentService.removeCardFromList(listId, cardId),

    /* Optimistic for the same reason as the bookmark: the row is deleted under
       the finger that pressed delete, not a beat later. */
    onMutate: async ({ listId, cardId }) => {
      const key = queryKeys.student.revisionLists();
      await qc.cancelQueries({ queryKey: key });

      const previous = qc.getQueryData<RevisionLists>(key);
      if (previous) {
        qc.setQueryData<RevisionLists>(key, {
          ...previous,
          lists: previous.lists.map((list) =>
            list.listId === listId
              ? {
                  ...list,
                  cards: list.cards?.filter((c) => c.cardId !== cardId),
                  cardsCount: Math.max(0, list.cardsCount - 1),
                }
              : list,
          ),
        });
      }
      return { previous };
    },

    onError: (_error, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(queryKeys.student.revisionLists(), context.previous);
      }
    },

    onSettled: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.student.revisionLists() }),
  });
}

export function useCreateRevisionList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: studentService.createRevisionList,
    onSuccess: () =>
      void qc.invalidateQueries({ queryKey: queryKeys.student.revisionLists() }),
  });
}

/* --- Quizzes -------------------------------------------------------------- */

export function useAvailableQuizzes() {
  return useQuery<Awaited<ReturnType<typeof studentService.availableQuizzes>>, ApiError>({
    queryKey: queryKeys.student.quizzes(),
    queryFn: studentService.availableQuizzes,
  });
}

export function useQuizDetails(quizId: number | undefined) {
  return useQuery<Awaited<ReturnType<typeof studentService.quizDetails>>, ApiError>({
    queryKey: queryKeys.student.quiz(quizId ?? 0),
    queryFn: () => studentService.quizDetails(quizId!),
    enabled: typeof quizId === "number" && quizId > 0,
  });
}

export function useSubmitQuiz() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: studentService.submitQuiz,
    onSuccess: (_data, { quizId }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.student.quizzes() });
      // The quiz's own detail now reports `alreadySubmitted`.
      void qc.invalidateQueries({ queryKey: queryKeys.student.quiz(quizId) });
      void qc.invalidateQueries({ queryKey: queryKeys.student.dashboard() });
      void qc.invalidateQueries({ queryKey: queryKeys.student.leaderboard() });
    },
  });
}
