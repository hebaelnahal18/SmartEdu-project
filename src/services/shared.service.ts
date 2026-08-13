import { api } from "@/api/client";
import type {
  AppNotification,
  Conversations,
  ConversationThread,
  LessonDetails,
} from "@/api/types/shared";
import type { SendChatMessageDto } from "@/api/types/models";

/** `/api/Messages/*` - the same conversation list for every role. */
export const messagesService = {
  conversations: () =>
    api.get<Conversations>("/api/Messages").then((r) => r.data),

  thread: (conversationId: number) =>
    api
      .get<ConversationThread>(`/api/Messages/${conversationId}`)
      .then((r) => r.data),

  send: (conversationId: number, body: SendChatMessageDto) =>
    api
      .post(`/api/Messages/${conversationId}/send`, body)
      .then((r) => r.data),

  markRead: (conversationId: number) =>
    api.put(`/api/Messages/${conversationId}/read`).then((r) => r.data),
};

/**
 * `/api/Notifications` - the signed-in account's own notifications.
 *
 * Read-only here on purpose. The route also exposes `mark-as-read` and a
 * `DELETE`, but neither belongs to a portal that has no notifications screen
 * to act from; the count is all the topbar bell needs.
 */
export const notificationsService = {
  list: () =>
    api.get<AppNotification[]>("/api/Notifications").then((r) => r.data),
};

/**
 * `/api/Lessons/*` - readable by students, teachers and admins alike.
 *
 * `/details` already returns the same `videos` and `files` arrays that
 * `/api/Lessons/{id}/videos` and `/{id}/files` return on their own, so those
 * two are deliberately not wrapped: a second request for data the screen
 * already holds is a duplicate, not an integration.
 */
export const lessonsService = {
  details: (lessonId: number) =>
    api
      .get<LessonDetails>(`/api/Lessons/${lessonId}/details`)
      .then((r) => r.data),
};
