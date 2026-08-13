import { useEffect, useMemo, useRef, useState } from "react";
import {
  useConversation,
  useConversations,
  useMarkConversationRead,
  useSendMessage,
} from "@/hooks/api/useShared";

/**
 * The chat inbox, in the shape the three portal screens already render.
 *
 * Student, teacher and parent all draw the same inbox with different styling,
 * so the data side is adapted once here rather than three times. Each screen
 * keeps its own layout, filter chips and bubble colours.
 *
 * The API's own field names are mapped to the view's (`otherUser.fullName` ->
 * `name`, `messageText` -> `lines`) in one place.
 *
 * The names below are captured from a live `/api/Messages` payload rather than
 * inferred from Swagger, which documents these responses without a schema.
 */
export interface ChatConversation {
  id: number;
  name: string;
  /** The other party's role, for the per-portal filter chips. */
  role: string;
  preview: string;
  time: string;
  unread: number;
  imageUrl: string;
}

export interface ChatBubble {
  id: number;
  from: "me" | "them";
  /** Split on newlines: the frames render a paragraph per line. */
  lines: string[];
  time: string;
}

export function useChat() {
  const list = useConversations();
  const [activeId, setActiveId] = useState<number | null>(null);

  const conversations = useMemo<ChatConversation[]>(
    () =>
      (list.data?.conversations ?? []).map((c) => ({
        id: c.conversationId,
        name: c.otherUser?.fullName ?? "",
        role: c.otherUser?.role ?? "",
        preview: c.lastMessage ?? "",
        time: c.lastMessageAtText ?? "",
        unread: c.unreadCount ?? 0,
        imageUrl: c.otherUser?.imageUrl ?? "",
      })),
    [list.data],
  );

  // Falls back to the first conversation so the panel is never blank while a
  // selection has not been made yet.
  const active =
    conversations.find((c) => c.id === activeId) ?? conversations[0] ?? null;

  const thread = useConversation(active?.id);
  const send = useSendMessage();

  /* Opening a thread is what marks it read - a real side effect on the server,
     so it belongs in an effect. `cleared` keeps it to once per conversation per
     mount: the list refetches after the call, which would otherwise re-trigger
     it in a loop. */
  const markRead = useMarkConversationRead();
  const cleared = useRef(new Set<number>());
  const openId = active?.id ?? null;
  const openUnread = active?.unread ?? 0;
  /* Depends on `mutate`, not on the mutation object. React Query hands back a
     fresh object on every render, so listing it here re-ran this effect on
     every render of every inbox - harmless only because `cleared` happened to
     short-circuit it. `mutate` itself is stable. */
  const markReadMutate = markRead.mutate;
  useEffect(() => {
    if (openId === null || openUnread === 0) return;
    if (cleared.current.has(openId)) return;
    cleared.current.add(openId);
    markReadMutate(openId);
  }, [openId, openUnread, markReadMutate]);

  const messages = useMemo<ChatBubble[]>(
    () =>
      (thread.data?.messages ?? []).map((m) => ({
        id: m.messageId,
        from: m.isMine ? "me" : "them",
        lines: (m.messageText ?? "").split("\n").filter(Boolean),
        time: m.createdAtText ?? "",
      })),
    [thread.data],
  );

  return {
    list,
    thread,
    conversations,
    messages,
    active,
    activeId: active?.id ?? null,
    select: setActiveId,
    send: (messageText: string) => {
      if (!active) return;
      send.mutate({ conversationId: active.id, messageText });
    },
    isSending: send.isPending,
  };
}
