import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Icon } from "@/components/icons";
import { Form, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { TILE_TONE_SOLID } from "@/components/data/tones";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { EmptyState } from "@/components/data/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { displayDate } from "@/lib/api-format";
import {
  useAdminNotifications,
  useSendNotification,
} from "@/hooks/api/useAdmin";

/**
 * Broadcast console: the thread list selects an audience, the panel composes
 * the notice.
 *
 * The list is a radio group rather than a set of buttons - picking a thread is
 * choosing one of several mutually exclusive options, and that is what lets
 * arrow keys move between them.
 */

/**
 * The audiences a notice can go to.
 *
 * `role` is what `SendAdminNotificationDto.targetRole` expects - the same
 * PascalCase names `LoginDto` uses. `null` means everyone, which the API
 * takes as an absent `targetRole`.
 *
 * This list is also the thread rail on the left: picking a row and picking the
 * "إلى" value are the same choice, so they are one source rather than two that
 * can disagree.
 */
const AUDIENCES = [
  { value: "all", label: "جميع المستخدمين", title: "اشعار عام", role: null, tone: "teal" },
  { value: "students", label: "الطلاب", title: "رسالة الى الطلاب", role: "Student", tone: "blue" },
  { value: "teachers", label: "المعلمات", title: "رسالة الى المعلمات", role: "Teacher", tone: "violet" },
  { value: "parents", label: "أولياء الامور", title: "رسالة الى أولياء الامور", role: "Guardian", tone: "pink" },
] as const;

const schema = z.object({
  audience: z.string().min(1, "اختر المستلمين"),
  body: z.string().min(10, "نص الرسالة قصير جدًا"),
});

type MessageForm = z.infer<typeof schema>;

export default function MessagesPage() {
  const [sent, setSent] = useState<string | null>(null);
  const send = useSendNotification();
  const history = useAdminNotifications();

  const form = useForm<MessageForm>({
    resolver: zodResolver(schema),
    defaultValues: { audience: "all", body: "" },
  });

  /* The rail and the "إلى" field drive one another, so the selection lives in
     the form rather than in separate state. */
  const selected = useWatch({ control: form.control, name: "audience" });
  const active = AUDIENCES.find((a) => a.value === selected) ?? AUDIENCES[0];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <section className="border-border bg-card flex flex-col rounded-md border p-2">
        <ul role="radiogroup" aria-label="الرسائل" className="flex flex-col gap-1">
          {AUDIENCES.map((thread) => {
            const isActive = thread.value === selected;
            return (
              <li key={thread.value}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  onClick={() => form.setValue("audience", thread.value)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-sm p-3 text-start transition-colors",
                    "focus-visible:ring-ring outline-none focus-visible:ring-2",
                    isActive ? "bg-surface-teal" : "hover:bg-muted",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center rounded-full",
                      TILE_TONE_SOLID[thread.tone],
                    )}
                  >
                    <Icon name="messages" size={22} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold">
                      {thread.title}
                    </span>
                    <span className="text-muted-foreground block truncate text-sm">
                      {`الى ${thread.label}`}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Under the audiences: what has actually been sent. */}
        <div className="border-border mt-3 border-t pt-3">
          <h2 className="text-muted-foreground px-3 pb-2 text-sm font-semibold">
            الإشعارات المرسلة
          </h2>

          {history.isPending ? (
            <div className="flex flex-col gap-2 px-3">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-12 rounded-sm" />
              ))}
            </div>
          ) : queryFailure(history) ? (
            <ErrorState
              message={queryFailure(history)!.message}
              className="py-4"
            />
          ) : (history.data?.notifications?.length ?? 0) === 0 ? (
            <EmptyState message="لا توجد إشعارات بعد" />
          ) : (
            <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
              {(history.data?.notifications ?? []).map((item) => (
                <li key={item.notificationId} className="rounded-sm p-3">
                  {/* Who it was for leads, when it was sent closes the row.
                      Written the other way round the date took the reading edge
                      and the name was pushed to the far side of the row. */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">
                      {item.roleText || item.fullName}
                    </span>
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {displayDate(item.createdAtText)}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-0.5 line-clamp-2 text-start text-sm">
                    {item.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Form
        form={form}
        onSubmit={(values) => {
          const audience =
            AUDIENCES.find((a) => a.value === values.audience) ?? AUDIENCES[0];
          setSent(null);
          send
            .mutateAsync({
              targetRole: audience.role,
              message: values.body,
              type: "General",
            })
            .then(() => {
              setSent(`تم إرسال الإشعار إلى ${audience.label}`);
              form.reset({ audience: values.audience, body: "" });
            })
            .catch(() => {
              // Surfaced through `send.error` below.
            });
        }}
        className="border-border bg-card flex flex-col gap-5 rounded-md border p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{active.title}</h2>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <FormField
            control={form.control}
            name="audience"
            label="إلى"
            className="min-w-56 flex-1"
          >
            {({ value, onChange, ...field }) => (
              <Select value={value} onValueChange={onChange}>
                <SelectTrigger id={field.id} className="w-full">
                  <SelectValue placeholder="جميع المستخدمين" />
                </SelectTrigger>
                <SelectContent>
                  {AUDIENCES.map((a) => (
                    <SelectItem key={a.value} value={a.value}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>

          <p className="text-muted-foreground flex items-center gap-1.5 pb-3 text-sm">
            <Icon name="clock" size={16} />
            مدة 10 دقائق
          </p>
        </div>

        <div className="border-border border-t pt-4">
          <p className="text-base font-semibold">مرحبا جميعا،</p>

          <FormField
            control={form.control}
            name="body"
            label="نص الإشعار"
            required
            className="mt-3"
          >
            {(field) => (
              <Textarea
                placeholder="تم اضافة درس جديد الى المنصة ، يرجى التحقق منه."
                {...field}
              />
            )}
          </FormField>

          <p className="mt-4 text-base">شكرا لكم .</p>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={send.isPending}>
          <Icon name="announcements" size={20} />
          {send.isPending ? "جارٍ الإرسال…" : "ارسال اشعار جديد"}
        </Button>

        {send.isError ? (
          <ErrorState message={send.error.message} className="py-2" />
        ) : null}

        {sent ? (
          <p role="status" className="text-success text-sm">
            {sent}
          </p>
        ) : null}
      </Form>
    </div>
  );
}
