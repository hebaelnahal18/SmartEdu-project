import { useMemo, useState } from "react";
import {
  ChatAvatar,
  ChatComposer,
  ChatFilters,
  ChatSearch,
  ConversationList,
  ConversationRow,
  MessageList,
  MessageRow,
} from "@/components/chat";
import { EmptyState } from "@/components/data/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useChat } from "@/hooks/api/useChat";

/** Chips filter on the other party's role, as the API reports it. */
const GROUPS = [
  { value: "all", label: "الكل" },
  { value: "Teacher", label: "المعلمون" },
  { value: "Admin", label: "الإدارة" },
] as const;

/**
 * Parent inbox.
 *
 * The frame puts the conversation list at the inline-start edge and the other
 * person's bubbles in pink, which is the opposite of the teacher inbox on both
 * counts - so those two choices are made here rather than inside the shared
 * chat parts.
 */
export default function ParentMessagesPage() {
  const [group, setGroup] = useState<(typeof GROUPS)[number]["value"]>("all");
  const [query, setQuery] = useState("");
  const chat = useChat();

  const conversations = useMemo(
    () =>
      chat.conversations.filter(
        (c) =>
          (group === "all" || c.role === group) &&
          (query.trim() === "" || c.name.includes(query.trim())),
      ),
    [chat.conversations, group, query],
  );

  const active = chat.active;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,20rem)_1fr]">
      <section className="border-border bg-card flex flex-col gap-3 rounded-md border p-4">
        <h2 className="text-lg font-semibold">الرسائل</h2>

        <ChatSearch
          value={query}
          onChange={setQuery}
          label="ابحث في المحادثة"
          placeholder="ابحث في المحادثة"
        />

        <ChatFilters
          options={GROUPS}
          value={group}
          onChange={setGroup}
          label="تصفية المحادثات"
        />

        {chat.list.isPending ? (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 rounded-sm" />
            ))}
          </div>
        ) : (
        <ConversationList
          label="المحادثات"
          isEmpty={conversations.length === 0}
        >
          {conversations.map((c) => (
            <ConversationRow
              key={c.id}
              selected={c.id === chat.activeId}
              onSelect={() => chat.select(c.id)}
              selectedClassName="bg-brand-pink-50"
            >
              <ChatAvatar name={c.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base font-semibold">
                  {c.name}
                </span>
                <span className="text-muted-foreground block truncate text-sm">
                  {c.preview}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-muted-foreground text-xs">{c.time}</span>
                {c.unread ? (
                  <span className="bg-primary text-primary-foreground flex size-5 items-center justify-center rounded-full text-2xs font-semibold tabular-nums">
                    {c.unread}
                  </span>
                ) : null}
              </span>
            </ConversationRow>
          ))}
        </ConversationList>
        )}
      </section>

      <section className="border-border bg-card flex min-h-[32rem] flex-col rounded-md border">
        {active ? (
          <>
            <header className="border-border flex items-center gap-3 border-b p-4">
              <ChatAvatar name={active.name} className="size-12" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">{active.name}</p>
                <p className="text-muted-foreground truncate text-sm">
                  {active.role}
                </p>
              </div>
              {/* A "خيارات المحادثة" ghost button sat here with no handler and
                  no menu behind it - `/api/Messages` exposes list, read, send
                  and start, and none of them is a per-conversation option a
                  parent could pick. It took focus and answered nothing. */}
            </header>

            <MessageList swapKey={chat.activeId ?? ""}>
              {chat.messages.map((m) => (
                <MessageRow
                  key={m.id}
                  align={m.from === "me" ? "end" : "start"}
                  avatarName={m.from === "me" ? "أنا" : active.name}
                  tone={m.from === "me" ? "neutral" : "pink"}
                  lines={m.lines}
                  time={m.time}
                />
              ))}
            </MessageList>

            {/* No `leading` attachment clip: `SendChatMessageDto` takes an
                `attachmentUrl`, not a file, and the API exposes no upload route
                for a guardian to produce one - so the paperclip could never
                attach anything. */}
            <ChatComposer
              className="border-border border-t"
              placeholder="اكتب رسالتك هنا..."
              onSend={chat.send}
            />
          </>
        ) : (
          <EmptyState
            className="my-auto"
            message={
              chat.list.isPending ? "جارٍ التحميل…" : "لا توجد محادثات بعد"
            }
          />
        )}
      </section>
    </div>
  );
}
