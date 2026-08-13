import { useState } from "react";
import { useEntered } from "@/components/motion/useEntered";
import { Icon } from "@/components/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Shared chat parts.
 *
 * Three portals draw a chat - parent, teacher and student - and the frames
 * disagree about almost everything visible: which side the conversation list
 * sits on, which side "my" bubbles sit on, whether a row shows a delivery tick
 * or an unread count, and what the composer carries.
 *
 * So this is deliberately a set of parts rather than one `ChatThread` taking
 * fifteen props. What is extracted is what is genuinely identical - the search
 * box, the filter chips, the selection semantics, the bubble layout and the
 * composer's draft handling. What differs stays in each screen, where it can be
 * read. A single component covering all three would have needed a flag per
 * difference, which is the same duplication wearing a costume.
 */

/* -------------------------------------------------------------------------- */

export function ChatSearch({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {

  return (
    <div className="relative">
      <Icon
        name="search"
        size={18}
        className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder ?? "بحث"}
        className="pe-11"
        aria-label={label}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * The group chips above a conversation list.
 *
 * `aria-pressed` rather than a radiogroup: these read as toggle buttons, and
 * the frames style them as such.
 */
export function ChatFilters<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-xs px-4 py-1.5 text-sm font-medium transition-colors",
            "focus-visible:ring-ring outline-none focus-visible:ring-2",
            value === option.value
              ? "bg-primary text-primary-foreground"
              : "border-border hover:bg-muted border",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export function ConversationList({
  label,
  isEmpty,
  children,
}: {
  label: string;
  isEmpty: boolean;
  children: React.ReactNode;
}) {

  return (
    <ul role="radiogroup" aria-label={label} className="flex flex-col gap-1">
      {children}
      {isEmpty ? (
        <li className="text-muted-foreground py-8 text-center text-sm">
          لا توجد محادثات
        </li>
      ) : null}
    </ul>
  );
}

/**
 * One selectable conversation.
 *
 * The row's contents are the caller's, because the three frames put different
 * things in them; what is shared is that selecting one is a radio choice, and
 * that the selected row takes the portal's own tint.
 */
export function ConversationRow({
  selected,
  onSelect,
  selectedClassName = "bg-accent",
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  selectedClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <li>
      <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={cn(
          "se-press flex w-full items-center gap-3 rounded-sm p-2.5 text-start",
          "focus-visible:ring-ring outline-none focus-visible:ring-2",
          selected ? selectedClassName : "hover:bg-muted",
        )}
      >
        {children}
      </button>
    </li>
  );
}

/** Initials stand in until avatars are exported. */
export function ChatAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-11 shrink-0", className)}>
      <AvatarFallback>{name.slice(0, 2)}</AvatarFallback>
    </Avatar>
  );
}

/* -------------------------------------------------------------------------- */

export function MessageList({
  dateLabel,
  swapKey,
  children,
}: {
  dateLabel?: string;
  /**
   * The conversation on screen. Passing it fades the thread once when the
   * user switches conversation, instead of one thread snapping into another.
   * Individual messages are never animated - a thread that replays itself on
   * every poll would be unreadable.
   */
  swapKey?: string | number;
  children: React.ReactNode;
}) {
  return (
    <MessageListBody key={swapKey} dateLabel={dateLabel}>
      {children}
    </MessageListBody>
  );
}

function MessageListBody({
  dateLabel,
  children,
}: {
  dateLabel?: string;
  children: React.ReactNode;
}) {
  const entered = useEntered();

  return (
    <div
      data-entered={entered ? "true" : "false"}
      className="se-swap flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4"
    >
      {dateLabel ? (
        <p className="text-muted-foreground text-center text-xs">{dateLabel}</p>
      ) : null}
      <ol className="flex flex-col gap-4">{children}</ol>
    </div>
  );
}

/**
 * Bubble surfaces, kept as named tones rather than raw classes.
 *
 * The portals disagree on which tone means "mine" - the parent frames tint the
 * other person's bubbles pink, the teacher and student frames tint your own
 * blue - so each screen names its own pair instead of a shared component
 * guessing.
 */
const TONE = {
  neutral: "bg-muted",
  primary: "bg-primary text-primary-foreground",
  pink: "bg-brand-pink-50",
  card: "bg-card border-border border",
} as const;

export type BubbleTone = keyof typeof TONE;

/**
 * One message.
 *
 * `align="start"` puts the avatar at the inline-start edge - the right, in
 * Arabic. Which speaker gets which edge is the caller's call, because the
 * frames genuinely differ: parent and student put the other person on the
 * right, teacher puts you there.
 */
export function MessageRow({
  align,
  avatarName,
  tone,
  author,
  quote,
  lines,
  time,
  pending,
}: {
  align: "start" | "end";
  avatarName: string;
  tone: BubbleTone;
  /** Name shown above the bubble; the teacher frame labels incoming messages. */
  author?: string;
  /** A message being replied to, rendered inside the bubble above the text. */
  quote?: { author: string; text: string };
  lines: string[];
  time: string;
  pending?: boolean;
}) {

  return (
    <li
      className={cn(
        "flex items-start gap-2",
        align === "end" && "flex-row-reverse",
      )}
    >
      <ChatAvatar name={avatarName} className="size-9" />

      <div className="max-w-[80%]">
        {author ? (
          <p className="text-muted-foreground mb-1 text-sm font-semibold">
            {author}
          </p>
        ) : null}

        <div
          className={cn(
            "rounded-md p-3 text-sm leading-relaxed transition-opacity",
            TONE[tone],
            // In-flight messages are dimmed so "sent" and "sending" are
            // distinguishable rather than looking identical.
            pending && "opacity-60",
          )}
        >
          {quote ? (
            <blockquote className="border-primary bg-black/5 mb-2 rounded-sm border-e-2 p-2">
              <cite className="text-primary block text-xs font-semibold not-italic">
                {quote.author}
              </cite>
              <span className="block">{quote.text}</span>
            </blockquote>
          ) : null}

          {lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>

        <p className="text-muted-foreground mt-1 text-xs">
          {pending ? "جارٍ الإرسال..." : time}
        </p>
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * The composer.
 *
 * It owns the draft, because every screen did the same three things with it:
 * trim, refuse to send an empty message, and clear on submit. `leading` and
 * `trailing` take whatever extra controls a frame hangs off the field - the
 * attachment clip, the microphone - so the shared part is the behaviour, not a
 * fixed row of buttons.
 *
 * Clearing on submit is immediate: with optimistic sending, the bubble is
 * already on screen, so holding the draft would show the text twice.
 */
export function ChatComposer({
  onSend,
  placeholder,
  leading,
  trailing,
  className,
}: {
  onSend: (body: string) => void;
  placeholder?: string;
  /** Controls opening the row at the inline-start edge - the attachment clip. */
  leading?: React.ReactNode;
  /** Controls tucked inside the field, at its inline-end - the microphone. */
  trailing?: React.ReactNode;
  className?: string;
}) {

  const [draft, setDraft] = useState("");
  const empty = draft.trim() === "";

  return (
    <form
      className={cn("flex items-center gap-2 p-3", className)}
      onSubmit={(event) => {
        event.preventDefault();
        if (empty) return;
        onSend(draft.trim());
        setDraft("");
      }}
    >
      {leading}

      <div className="border-input flex flex-1 items-center gap-1 rounded-sm border px-3">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={placeholder ?? "اكتب رسالة"}
          aria-label="نص الرسالة"
          className="border-0 px-0 focus-visible:ring-0"
        />
        {trailing}
      </div>

      {/* Send closes the row, so it lands at the inline-end edge - the left, in
          Arabic - which is where all three frames put it. */}
      <Button type="submit" size="icon" disabled={empty} className="shrink-0">
        <Icon name="announcements" label="إرسال" />
      </Button>
    </form>
  );
}
