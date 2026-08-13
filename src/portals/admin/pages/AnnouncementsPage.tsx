import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Icon, type IconName } from "@/components/icons";
import { Form, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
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
import {
  useAdminAnnouncements,
  useCreateAnnouncement,
  useDeleteAnnouncement,
} from "@/hooks/api/useAdmin";
import { EmptyState } from "@/components/data/EmptyState";
import { PanelCard } from "@/components/data/PanelCard";
import { TonePill } from "@/components/data/TonePill";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary, ErrorState } from "@/components/data/QueryBoundary";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import type { AdminAnnouncement } from "@/api/types/admin";
import { displayDate } from "@/lib/api-format";
import type { CreateAdminAnnouncementDto } from "@/api/types/models";

/**
 * The form's own recipient ids mapped onto the roles the API names in
 * `targetRoles`. Swagger types the field as `string[]` without an enum, so
 * these follow the PascalCase role names `LoginDto` uses.
 */
const TARGET_ROLE: Record<string, string> = {
  teachers: "Teacher",
  parents: "Guardian",
  students: "Student",
};

/** The form's category ids mapped onto the API's own category names. */
const API_CATEGORY: Record<string, string> = {
  admin: "Administrative",
  academic: "Academic",
  events: "Events",
};

const CATEGORIES = [
  { id: "admin", label: "إداري", icon: "settings", tone: "blue" },
  { id: "academic", label: "أكاديمية", icon: "lessons", tone: "violet" },
  { id: "events", label: "فعاليات", icon: "schedule", tone: "teal" },
] as const;

const RECIPIENTS = [
  { id: "teachers", label: "المعلمون" },
  { id: "parents", label: "اولياء الامور" },
  { id: "students", label: "الطلاب" },
] as const;

const schema = z.object({
  category: z.string().min(1, "اختر فئة الإعلان"),
  title: z.string().min(3, "اكتب عنوان الإعلان"),
  recipients: z.array(z.string()).min(1, "اختر مستلمًا واحدًا على الأقل"),
  department: z.string().optional(),
  grade: z.string().optional(),
  endDate: z.string().optional(),
  time: z.string().optional(),
  publishDate: z.string().min(1, "اختر تاريخ النشر"),
  content: z.string().min(10, "محتوى الإعلان قصير جدًا"),
});

type AnnouncementForm = z.infer<typeof schema>;

export default function AnnouncementsPage() {
  const [result, setResult] = useState<string | null>(null);
  const create = useCreateAnnouncement();
  const published = useAdminAnnouncements();
  const remove = useDeleteAnnouncement();
  const confirm = useConfirmDelete<AdminAnnouncement>();

  /* `saveAsDraft` is a field on the create body, so publishing and drafting are
     one endpoint with a different flag rather than two. Which button was
     pressed is held here because the form itself has no field for it. */
  const [asDraft, setAsDraft] = useState(false);

  const form = useForm<AnnouncementForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: "",
      title: "",
      recipients: [],
      department: "",
      grade: "",
      endDate: "",
      time: "",
      publishDate: "",
      content: "",
    },
  });

  /* `useWatch` rather than `form.watch`: the latter hands back a fresh function
     on every render, which React Compiler cannot memoize around - it bails out
     of compiling this whole component. `useWatch` subscribes to just these two
     fields and returns values, so the component compiles and re-renders only
     when they actually change. */
  const category = useWatch({ control: form.control, name: "category" });
  const recipients = useWatch({ control: form.control, name: "recipients" });

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-lg font-semibold">انشاء اعلان جديد</h2>

      <Form
        form={form}
        onSubmit={(values) => {
          /* Body is `CreateAdminAnnouncementDto`, field for field. The form's
             own ids are translated to the API's names above rather than being
             sent raw. */
          const body: CreateAdminAnnouncementDto = {
            title: values.title,
            message: values.content,
            category: API_CATEGORY[values.category] ?? values.category,
            targetRoles: values.recipients.map((r) => TARGET_ROLE[r] ?? r),
            schoolClassId:
              values.grade && values.grade !== "all"
                ? Number(values.grade)
                : null,
            publishAt: values.publishDate || null,
            expiresAt: values.endDate || null,
            saveAsDraft: asDraft,
          };

          create
            .mutateAsync(body)
            .then(() => {
              setResult(
                asDraft
                  ? `تم حفظ الإعلان كمسودة: ${values.title}`
                  : `تم نشر الإعلان: ${values.title}`,
              );
              form.reset();
              setAsDraft(false);
            })
            .catch(() => {
              // Surfaced through `create.error` below.
            });
        }}
        className="border-border bg-card rounded-md border p-6"
      >
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="category"
              label="فئة الإعلان"
              required
            >
              {({ value, onChange, ...field }) => (
                <div className="flex flex-col gap-3">
                  <Select value={value} onValueChange={onChange}>
                    <SelectTrigger
                      id={field.id}
                      aria-invalid={field["aria-invalid"]}
                      className="w-full"
                    >
                      <SelectValue placeholder="اختر فئة الاعلان" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {/* Quick-pick tiles mirroring the select, as in the file. */}
                  <div className="flex flex-col gap-2">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onChange(c.id)}
                        aria-pressed={value === c.id}
                        className={cn(
                          "flex items-center gap-2 rounded-sm px-4 py-3 text-start text-sm font-medium transition-all",
                          TILE_TONE_SOLID[c.tone],
                          value === c.id
                            ? "ring-primary ring-2"
                            : "opacity-90 hover:opacity-100",
                        )}
                      >
                        <Icon name={c.icon as IconName} size={18} />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </FormField>
          </div>

          <div className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="title"
              label="عنوان الإعلان"
              required
            >
              {(field) => <Input placeholder="اكتب عنوان الاعلان" {...field} />}
            </FormField>

            <FormField
              control={form.control}
              name="recipients"
              label="المستلمون"
              required
            >
              {({ onChange }) => (
                <div className="flex flex-wrap gap-3">
                  {RECIPIENTS.map((r) => {
                    const checked = recipients.includes(r.id);
                    return (
                      <label
                        key={r.id}
                        className="border-border flex flex-1 cursor-pointer items-center justify-between gap-3 rounded-sm border px-4 py-2.5 text-sm"
                      >
                        {r.label}
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            onChange(
                              v
                                ? [...recipients, r.id]
                                : recipients.filter((x) => x !== r.id),
                            )
                          }
                          // Radix renders a `button role="checkbox"`, which the
                          // wrapping label does not name - see SignInPage.
                          aria-label={r.label}
                        />
                      </label>
                    );
                  })}
                </div>
              )}
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="department"
                label="الاقسام (اختياري)"
              >
                {({ value, onChange, ...field }) => (
                  <Select value={value} onValueChange={onChange}>
                    <SelectTrigger id={field.id} className="w-full">
                      <SelectValue placeholder="جميع الاقسام" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الاقسام</SelectItem>
                      <SelectItem value="primary">الابتدائي</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </FormField>

              <FormField control={form.control} name="grade" label="الصفوف">
                {({ value, onChange, ...field }) => (
                  <Select value={value} onValueChange={onChange}>
                    <SelectTrigger id={field.id} className="w-full">
                      <SelectValue placeholder="جميع الصفوف" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الصفوف</SelectItem>
                      <SelectItem value="4">الصف الرابع</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </FormField>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <FormField
                control={form.control}
                name="endDate"
                label="تاريخ الانتهاء (اختياري)"
              >
                {(field) => <Input type="date" {...field} />}
              </FormField>
              <FormField control={form.control} name="time" label="الوقت">
                {(field) => <Input type="time" {...field} />}
              </FormField>
              <FormField
                control={form.control}
                name="publishDate"
                label="تاريخ النشر"
                required
              >
                {(field) => <Input type="date" {...field} />}
              </FormField>
            </div>
          </div>
        </div>

        <FormField
          control={form.control}
          name="content"
          label="محتوى الإعلان"
          required
          className="mt-6"
        >
          {(field) => (
            <Textarea placeholder="اكتب محتوى الاعلان" {...field} />
          )}
        </FormField>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button
            type="submit"
            disabled={create.isPending}
            onClick={() => setAsDraft(false)}
          >
            <Icon name="announcements" size={18} />
            {create.isPending && !asDraft ? "جارٍ النشر…" : "نشر الآن"}
          </Button>
          {/* Scheduling is the same submit with a future `publishAt`, which
              the "تاريخ النشر" field already sets - so the control names what
              it does instead of implying a separate flow. */}
          <Button
            type="submit"
            variant="ghost"
            disabled={create.isPending}
            onClick={() => setAsDraft(true)}
          >
            <Icon name="lessons" size={18} />
            {create.isPending && asDraft ? "جارٍ الحفظ…" : "حفظ كمسودة"}
          </Button>
        </div>

        {create.isError ? (
          <ErrorState message={create.error.message} className="mt-4 py-2" />
        ) : null}

        {result ? (
          <p role="status" className="text-success mt-4 text-sm">
            {result}
          </p>
        ) : null}

        {/* Keeps the selected category visible to assistive tech when the
            quick-pick tiles are used instead of the select. */}
        <span className="sr-only" aria-live="polite">
          {category
            ? `الفئة المختارة: ${(() => {
                  const found = CATEGORIES.find((c) => c.id === category);
                  return found ? found.label : "";
                })()}`
            : ""}
        </span>
      </Form>

      {/* What has already gone out. Creating without being able to see or
          withdraw is half a screen, and both routes exist. */}
      <PanelCard title="الإعلانات المنشورة">
        <QueryBoundary
          query={published}
          fallback={
            <div className="flex flex-col gap-3">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-20 rounded-sm" />
              ))}
            </div>
          }
          isEmpty={(data) => (data.announcements?.length ?? 0) === 0}
          empty={<EmptyState message="لا توجد إعلانات منشورة" />}
        >
          {(data) => (
            <ul className="flex flex-col gap-3">
              {(data.announcements ?? []).map((item) => (
                <li
                  key={item.announcementId}
                  className="border-border flex items-start gap-3 rounded-sm border p-3"
                >
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="text-destructive shrink-0"
                    disabled={remove.isPending}
                    onClick={() => confirm.ask(item)}
                    aria-label={`حذف ${item.title}`}
                  >
                    <Icon name="delete" />
                  </Button>

                  <div className="min-w-0 flex-1 text-start">
                    <div className="flex flex-wrap items-center gap-2">
                      <TonePill tone={item.isImportant ? "danger" : "info"}>
                        {item.categoryText || item.category}
                      </TonePill>
                      <p className="truncate text-base font-semibold">
                        {item.title}
                      </p>
                    </div>
                    <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                      {item.content}
                    </p>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {displayDate(item.createdAtText)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </QueryBoundary>

        {/* Only when the failure was not raised inside the confirmation
            dialog, which reports it in place. */}
        {remove.isError && !confirm.isOpen ? (
          <ErrorState message={remove.error.message} className="py-2" />
        ) : null}
      </PanelCard>

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف الإعلان"
        description={`سيتم حذف «${confirm.target?.title ?? ""}» نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target &&
          remove.mutate(confirm.target.announcementId, {
            onSuccess: () => {
              confirm.dismiss();
              /* Clear the publish banner: it names a record that is being
                 deleted. */
              setResult(null);
            },
          })
        }
      />
    </div>
  );
}
