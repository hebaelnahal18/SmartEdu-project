import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  lessonsService,
  messagesService,
  notificationsService,
} from "@/services/shared.service";
import { queryKeys } from "@/hooks/api/queryKeys";
import type { ApiError } from "@/api/interceptors/error";

/** Conversations, shared by every portal's messages screen. */
export function useConversations() {
  return useQuery<Awaited<ReturnType<typeof messagesService.conversations>>, ApiError>({
    queryKey: queryKeys.shared.conversations(),
    queryFn: messagesService.conversations,
  });
}

export function useConversation(conversationId: number | undefined) {
  return useQuery<Awaited<ReturnType<typeof messagesService.thread>>, ApiError>({
    queryKey: queryKeys.shared.conversation(conversationId ?? 0),
    queryFn: () => messagesService.thread(conversationId!),
    enabled: typeof conversationId === "number" && conversationId > 0,
  });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      conversationId,
      messageText,
    }: {
      conversationId: number;
      messageText: string;
    }) => messagesService.send(conversationId, { messageText }),
    onSuccess: (_d, { conversationId }) => {
      void qc.invalidateQueries({
        queryKey: queryKeys.shared.conversation(conversationId),
      });
      // The list carries the last message and the unread badge.
      void qc.invalidateQueries({ queryKey: queryKeys.shared.conversations() });
    },
  });
}

/**
 * Clear a conversation's unread badge.
 *
 * Opening a thread is what marks it read, so this fires from `useChat` rather
 * than from a control - there is no "mark as read" button in any of the three
 * inbox frames.
 */
export function useMarkConversationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: number) =>
      messagesService.markRead(conversationId),
    onSuccess: (_data, conversationId) => {
      void qc.invalidateQueries({
        queryKey: queryKeys.shared.conversation(conversationId),
      });
      void qc.invalidateQueries({ queryKey: queryKeys.shared.conversations() });
    },
  });
}

/**
 * The account's own notifications.
 *
 * `/api/Notifications` is readable by a guardian and was not wired to anything,
 * while the topbar bell counted from a hard-coded literal. The endpoint answers
 * an array, so a body that is not one is treated as empty rather than reaching
 * `.filter` and taking the shell down.
 */
export function useNotifications() {
  return useQuery<
    Awaited<ReturnType<typeof notificationsService.list>>,
    ApiError
  >({
    queryKey: queryKeys.shared.notifications(),
    queryFn: notificationsService.list,
    staleTime: 60_000,
  });
}

export function useLessonDetails(lessonId: number | undefined) {
  return useQuery<Awaited<ReturnType<typeof lessonsService.details>>, ApiError>({
    queryKey: queryKeys.shared.lesson(lessonId ?? 0),
    queryFn: () => lessonsService.details(lessonId!),
    enabled: typeof lessonId === "number" && lessonId > 0,
  });
}
