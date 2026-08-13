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
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/data/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { useChat, type ChatConversation } from "@/hooks/api/useChat";

/** Chips filter on the other party's role, as the API reports it. */
const CONTACT_GROUPS = [
  { value: "all", label: "الكل" },
  { value: "Student", label: "الطلاب" },
  { value: "Guardian", label: "أولياء الأمور" },
  { value: "Admin", label: "الإدارة" },
] as const;

/**
 * Teacher inbox.
 *
 * Delivery state is rendered as ticks, which is the convention users expect -
 * but a tick shape is not readable on its own, so each carries an accessible
 * label ("تم الإرسال" / "تم التسليم" / "تمت القراءة").
 *
 * Unlike the parent inbox, this frame puts the conversation list at the
 * inline-end edge and your own bubbles at the inline-start edge, so both
 * choices are made here rather than in the shared chat parts.
 */
export default function TeacherMessagesPage() {
  const [group, setGroup] =
    useState<(typeof CONTACT_GROUPS)[number]["value"]>("all");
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
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الرسائل" />
      <h2 className="text-xl font-semibold">الرسائل</h2>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,24rem)_1fr]">
        {/* The conversation list occupies the first grid track, so it lands at
            the inline-start edge - the right, in Arabic - with the thread
            beside it on the left. That is what 2916:4418 draws. */}
        <section className="border-border bg-card order-2 flex min-h-[32rem] flex-col rounded-md border">
          {active ? (
          <>
          <header className="border-border flex items-center gap-3 border-b p-4">
            {/* `/api/Messages` is list, open, send and mark-read. There is no
                call signalling of any kind, and no endpoint that ends or
                archives a conversation. All three stay on the frame but inert. */}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon-xs"
                disabled
                title="إنهاء المحادثة غير متاح حاليًا"
              >
                <Icon name="close" label="إنهاء المحادثة" />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled
                title="المكالمات الصوتية غير مدعومة حاليًا"
              >
                <Icon name="microphone" label="مكالمة صوتية" />
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                disabled
                title="مكالمات الفيديو غير مدعومة حاليًا"
              >
                <Icon name="view" label="مكالمة فيديو" />
              </Button>
            </div>

            <div className="min-w-0 flex-1 text-start">
              <p className="truncate text-base font-semibold">{active.name}</p>
              <p className="text-muted-foreground truncate text-sm">
                {(() => {
                  const group = CONTACT_GROUPS.find(
                    (g) => g.value === active.role,
                  );
                  return group ? group.label : active.role;
                })()}
              </p>
            </div>

            <ChatAvatar name={active.name} />
          </header>

          <MessageList swapKey={chat.activeId ?? ""}>
            {chat.messages.map((m) => (
              <MessageRow
                key={m.id}
                align={m.from === "me" ? "end" : "start"}
                avatarName={m.from === "me" ? "أنا" : active.name}
                tone={m.from === "me" ? "primary" : "neutral"}
                author={m.from === "them" ? active.name : undefined}
                lines={m.lines}
                time={m.time}
              />
            ))}
          </MessageList>

          <ChatComposer
            placeholder="اكتب رسالة هنا..."
            onSend={chat.send}
            trailing={
              /* `POST /{conversationId}/send` carries a message string and
                 nothing else - no attachment part, no audio. */
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled
                  title="التسجيل الصوتي غير مدعوم حاليًا"
                >
                  <Icon name="microphone" label="تسجيل صوتي" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled
                  title="إرفاق الصور غير مدعوم حاليًا"
                >
                  <Icon name="upload" label="إرفاق صورة" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled
                  title="إرفاق الملفات غير مدعوم حاليًا"
                >
                  <Icon name="attach" label="إرفاق ملف" />
                </Button>
              </>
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

        <section className="border-border bg-card order-1 flex flex-col gap-3 rounded-md border p-4">
          <ChatSearch
            value={query}
            onChange={setQuery}
            label="بحث في المحادثات"
            placeholder="بحث في الدروس..."
          />

          <ChatFilters
            options={CONTACT_GROUPS}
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
                selectedClassName="bg-surface-violet"
              >
                <span className="flex shrink-0 flex-col items-start gap-1">
                  <span className="text-muted-foreground text-xs">
                    {c.time}
                  </span>
                  <Receipt conversation={c} />
                </span>

                <span className="min-w-0 flex-1 text-start">
                  <span className="block truncate text-base font-semibold">
                    {c.name}
                  </span>
                  <span className="text-muted-foreground flex items-center justify-start gap-1 truncate text-sm">
                    {c.preview}
                  </span>
                </span>

                <ChatAvatar name={c.name} />
              </ConversationRow>
            ))}
          </ConversationList>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * Unread count.
 *
 * The frame also drew sent/delivered/read ticks, but `/api/Messages` reports
 * only `unreadCount` - there is no per-message delivery state to render, and
 * a tick that always says the same thing would be worse than none.
 */
function Receipt({ conversation }: { conversation: ChatConversation }) {
  if (!conversation.unread) return null;

  return (
    <span className="bg-primary text-primary-foreground text-2xs flex size-5 items-center justify-center rounded-full font-semibold tabular-nums">
      {conversation.unread}
    </span>
  );
}
