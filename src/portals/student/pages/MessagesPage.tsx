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
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/data/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useChat } from "@/hooks/api/useChat";

/** Chips filter on the other party's role, as the API reports it. */
const STUDENT_CONTACT_GROUPS = [
  { value: "all", label: "الكل" },
  { value: "Teacher", label: "المعلمون" },
  { value: "Admin", label: "الإدارة" },
] as const;

/**
 * Teacher-and-student chat (frame `2253:1942`).
 *
 * The third chat in the file, and built from the shared search box, chip row,
 * bubble list and composer in `components/chat`.
 *
 * Its own decisions: the conversation list leads at the inline-start edge on a
 * tinted panel, and the other person's bubbles sit on that same edge with your
 * own opposite them, which is how the frame reads.
 */
export default function StudentMessagesPage() {
  const [group, setGroup] =
    useState<(typeof STUDENT_CONTACT_GROUPS)[number]["value"]>("all");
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
    <div className="se-page grid items-start gap-4 md:grid-cols-[minmax(0,20rem)_1fr]">
      <section className="bg-brand-blue-100 flex flex-col gap-3 rounded-md p-4">
        {/* No "new conversation" control: `POST /api/Messages/start` needs a
            `receiverAppUserId`, and nothing a student may call lists the
            teachers or admins with their user ids - so the picker behind that
            button has no source. A control that cannot answer a click is worse
            than one that is not there. */}
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">رسائل</h2>
        </div>

        <ChatSearch value={query} onChange={setQuery} label="بحث في المحادثات" />

        <ChatFilters
          options={STUDENT_CONTACT_GROUPS}
          value={group}
          onChange={setGroup}
          label="تصفية جهات الاتصال"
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
              selectedClassName="bg-card"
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

              {/* Latin numerals inside Arabic reorder unpredictably without an
                  explicit direction. */}
              <span
                dir="ltr"
                className="text-muted-foreground shrink-0 text-xs"
              >
                {c.time}
              </span>
            </ConversationRow>
          ))}
        </ConversationList>
        )}
      </section>

      <section className="border-border bg-card flex min-h-[32rem] flex-col rounded-md border">
        {active ? (
          <>
            <header className="bg-brand-blue-100 flex items-center gap-3 rounded-t-md p-4">
              <ChatAvatar name={active.name} />
              <p className="min-w-0 flex-1 truncate text-base font-semibold">
                {active.name}
              </p>
              {/* `/api/Messages` is list, open, send and mark-read - there is
                  no mute, archive, rename or delete for a conversation, so
                  this opens nothing. Left in place at the frame's position but
                  inert, rather than shipping a control that swallows taps. */}
              <Button
                variant="ghost"
                size="icon-sm"
                disabled
                title="خيارات المحادثة غير متاحة حاليًا"
              >
                <Icon name="more" label="خيارات المحادثة" />
              </Button>
            </header>

            <MessageList swapKey={chat.activeId ?? ""}>
              {chat.messages.map((m) => (
                <MessageRow
                  key={m.id}
                  align={m.from === "me" ? "end" : "start"}
                  avatarName={m.from === "me" ? "أنا" : active.name}
                  tone={m.from === "me" ? "primary" : "card"}
                  lines={m.lines}
                  time={m.time}
                />
              ))}
            </MessageList>

            <ChatComposer
              onSend={chat.send}
              /* `POST /{conversationId}/send` carries a message string and
                 nothing else: no attachment part, no audio. Both controls are
                 in the frame, so they stay, but inert until the API grows a
                 way to carry a file. */
              leading={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled
                  title="إرفاق الملفات غير مدعوم حاليًا"
                >
                  <Icon name="attach" label="إرفاق ملف" />
                </Button>
              }
              trailing={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled
                  title="التسجيل الصوتي غير مدعوم حاليًا"
                >
                  <Icon name="microphone" label="تسجيل صوتي" />
                </Button>
              }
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
