import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateLesson } from "@/hooks/api/useTeacher";
import { formatNumber } from "@/lib/format";
import type { LessonCreateDto } from "@/api/types/models";
import type { TeacherLessonRow } from "@/api/types/teacher-lessons";

/**
 * Add a lesson to a class - `POST /api/Lessons`, body `LessonCreateDto`.
 *
 * The class and subject are not fields. This dialog is opened from a screen
 * that is already scoped to one `schoolClassId`/`subjectId` pair from the
 * teacher's own `/classes` list, so they arrive as props: two selects here
 * would let a teacher compose a pair they do not hold, which the server would
 * reject after the fact.
 *
 * `teacherId` is likewise not a field - it is the signed-in teacher's own id,
 * read from the same `/classes` response the page already holds.
 *
 * Every field the spec marks required is required here; `imageUrl` and
 * `overview`, the two it marks nullable, are optional. Nothing on this form is
 * stricter or looser than the contract.
 */
const schema = z.object({
  title: z.string().trim().min(1, "أدخل عنوان الدرس"),
  /* Text inputs, validated as whole positive numbers. `z.coerce.number()` would
     turn an empty field into 0 and report "الحد الأدنى 1" for a field the
     teacher simply has not filled in yet. */
  lessonNumber: z
    .string()
    .min(1, "أدخل رقم الدرس")
    .regex(/^\d+$/, "رقم الدرس يجب أن يكون رقمًا صحيحًا")
    .refine((v) => Number(v) >= 1, "رقم الدرس يبدأ من ١"),
  chapterNumber: z
    .string()
    .min(1, "أدخل رقم الوحدة")
    .regex(/^\d+$/, "رقم الوحدة يجب أن يكون رقمًا صحيحًا")
    .refine((v) => Number(v) >= 1, "رقم الوحدة يبدأ من ١"),
  overview: z.string(),
  imageUrl: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^https?:\/\//i.test(v),
      "أدخل رابطًا يبدأ بـ http أو https",
    ),
});

type LessonForm = z.infer<typeof schema>;

const EMPTY: LessonForm = {
  title: "",
  lessonNumber: "",
  chapterNumber: "",
  overview: "",
  imageUrl: "",
};

const num = (n: number) => formatNumber(n, "arabic");

export function CreateLessonDialog({
  open,
  onOpenChange,
  teacherId,
  schoolClassId,
  subjectId,
  className,
  subjectName,
  lessons,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The signed-in teacher's own id, from `/api/TeacherDashboard/classes`. */
  teacherId: number;
  schoolClassId: number;
  subjectId: number;
  className: string;
  subjectName: string;
  /** The class's existing lessons, used only to suggest the next numbers. */
  lessons: TeacherLessonRow[];
}) {
  const create = useCreateLesson();

  const form = useForm<LessonForm>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  /* Where the class has got to, from the list the page is already showing.
     Suggested rather than enforced - the API accepts any numbering, and a
     teacher inserting a lesson between two others is entitled to. */
  const nextLesson =
    lessons.reduce((max, l) => Math.max(max, l.lessonNumber || 0), 0) + 1;
  const lastChapter = lessons.reduce(
    (max, l) => Math.max(max, l.chapterNumber || 0),
    0,
  );

  /* Filled on open, not through `defaultValues`: the dialog stays mounted
     between openings, and `FormDialog` resets it on close - so the suggestion
     has to be reapplied each time rather than captured once at mount. */
  const reset = form.reset;
  useEffect(() => {
    if (open) {
      reset({
        ...EMPTY,
        lessonNumber: String(nextLesson),
        chapterNumber: String(Math.max(1, lastChapter)),
      });
    }
  }, [open, reset, nextLesson, lastChapter]);

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة درس"
      description={`سيُضاف الدرس إلى ${className} - ${subjectName}. الحقول المعلَّمة بنجمة مطلوبة.`}
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة الدرس"
      onSubmit={(values) => {
        const body: LessonCreateDto = {
          teacherId,
          subjectId,
          schoolClassId,
          /* Shared DTO: `lessonId` belongs to `PUT /api/Lessons/{id}` and has
             no meaning on create. See `teacherService.createLesson`. */
          lessonId: 0,
          title: values.title.trim(),
          lessonNumber: Number(values.lessonNumber),
          chapterNumber: Number(values.chapterNumber),
          /* Both nullable in the spec; an untouched field is no value, not an
             empty string. */
          overview: values.overview.trim() || null,
          imageUrl: values.imageUrl.trim() || null,
        };
        create.mutate(body, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="title"
          label="عنوان الدرس"
          required
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="chapterNumber"
          label="رقم الوحدة"
          required
          description={
            lastChapter > 0 ? `آخر وحدة في هذه المادة: ${num(lastChapter)}` : undefined
          }
        >
          {({ id, ...field }) => (
            <Input
              id={id}
              type="number"
              min={1}
              step={1}
              dir="ltr"
              inputMode="numeric"
              {...field}
            />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="lessonNumber"
          label="رقم الدرس"
          required
          description={`المقترح التالي: ${num(nextLesson)}`}
        >
          {({ id, ...field }) => (
            <Input
              id={id}
              type="number"
              min={1}
              step={1}
              dir="ltr"
              inputMode="numeric"
              {...field}
            />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="overview"
          label="نبذة عن الدرس"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Textarea id={id} {...field} />}
        </FormField>

        {/* A link, not an upload. `POST /api/Lessons` takes `imageUrl` as a
            string and there is no lesson-image upload route anywhere in the
            spec - the multipart routes under `/TeacherDashboard/lessons/{id}`
            attach videos and files to a lesson that already exists. */}
        <FormField
          control={form.control}
          name="imageUrl"
          label="رابط صورة الدرس"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => (
            <Input id={id} type="url" dir="ltr" placeholder="https://" {...field} />
          )}
        </FormField>
      </div>
    </FormDialog>
  );
}
