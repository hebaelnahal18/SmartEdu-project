import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminLessons, useCreateQuiz } from "@/hooks/api/useAdmin";
import type { QuizCreateDto } from "@/api/types/models";

/**
 * Create a quiz - `POST /api/Quizzes`, body `QuizCreateDto`.
 *
 * `lessonId` and `title` are the spec's two required fields; the rest are
 * optional and are only sent when filled, so the server keeps its own defaults
 * for the ones the admin leaves alone.
 *
 * The bounds on `totalMarks` (1-1000) and `timeLimitMinutes` (1-300) are the
 * spec's own, enforced here so the refusal reads in Arabic on the field rather
 * than arriving as a generic 400.
 *
 * Questions are not part of this form. `POST /api/Quizzes` declares no response
 * schema, so the new quiz's id is not knowable from the call, and
 * `POST /api/Quizzes/question` needs one - they cannot be a single flow. The
 * row's own "add question" action covers it once the quiz exists.
 */
const optionalInt = (max: number, message: string) =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === "" || (/^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= max),
      message,
    );

const schema = z.object({
  lessonId: z.string().min(1, "اختر الدرس"),
  title: z.string().trim().min(2, "أدخل عنوان الاختبار"),
  description: z.string(),
  totalMarks: optionalInt(1000, "الدرجة الكلية بين ١ و١٠٠٠"),
  timeLimitMinutes: optionalInt(300, "المدة بين ١ و٣٠٠ دقيقة"),
  isPublished: z.boolean(),
});

type QuizForm = z.infer<typeof schema>;

export function CreateQuizDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateQuiz();
  /* The lesson list is the admin lessons screen's own query, so opening this
     from there costs nothing. It arrives grouped by subject, which is also how
     the picker reads best - a flat list of lesson titles gives no clue which
     subject a "الوحدة الأولى" belongs to. */
  const lessons = useAdminLessons();
  const cards = lessons.data?.lessonCards ?? [];
  const hasLessons = cards.some((card) => card.lessons.length > 0);

  const form = useForm<QuizForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      lessonId: "",
      title: "",
      description: "",
      totalMarks: "",
      timeLimitMinutes: "",
      isPublished: false,
    },
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة اختبار"
      description="سيُنشأ اختبار جديد على الدرس المختار، وتُضاف أسئلته بعد إنشائه. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة الاختبار"
      onSubmit={(values) => {
        const body: QuizCreateDto = {
          lessonId: Number(values.lessonId),
          title: values.title.trim(),
          description: values.description.trim() || null,
          isPublished: values.isPublished,
        };
        /* Omitted rather than sent as 0 when blank: both are bounded at a
           minimum of 1, so a zero would be refused, and "not specified" is what
           an empty field means. */
        if (values.totalMarks.trim()) body.totalMarks = Number(values.totalMarks);
        if (values.timeLimitMinutes.trim())
          body.timeLimitMinutes = Number(values.timeLimitMinutes);

        create.mutate(body, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="lessonId"
          label="الدرس"
          required
          className="sm:col-span-2"
          description={
            lessons.isError
              ? "تعذر تحميل قائمة الدروس"
              : !lessons.isPending && !hasLessons
                ? "لا توجد دروس لإنشاء اختبار عليها"
                : undefined
          }
        >
          {({ value, onChange, id, ...field }) => (
            <Select value={value} onValueChange={onChange} disabled={!hasLessons}>
              <SelectTrigger
                id={id}
                className="w-full"
                aria-invalid={field["aria-invalid"]}
              >
                <SelectValue placeholder="اختر الدرس" />
              </SelectTrigger>
              <SelectContent>
                {cards
                  .filter((card) => card.lessons.length > 0)
                  .map((card) => (
                    <SelectGroup key={card.subjectId}>
                      <SelectLabel>{card.subjectName}</SelectLabel>
                      {card.lessons.map((lesson) => (
                        <SelectItem
                          key={lesson.lessonId}
                          value={String(lesson.lessonId)}
                        >
                          {lesson.title}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          control={form.control}
          name="title"
          label="عنوان الاختبار"
          required
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="totalMarks"
          label="الدرجة الكلية"
          description="اختياري"
        >
          {({ id, ...field }) => (
            <Input
              id={id}
              type="number"
              min={1}
              max={1000}
              step={1}
              dir="ltr"
              {...field}
            />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="timeLimitMinutes"
          label="المدة بالدقائق"
          description="اختياري"
        >
          {({ id, ...field }) => (
            <Input
              id={id}
              type="number"
              min={1}
              max={300}
              step={1}
              dir="ltr"
              {...field}
            />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="description"
          label="الوصف"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Textarea id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="isPublished"
          label="النشر"
          description="اختبار غير منشور لا يظهر للطلاب"
          className="sm:col-span-2"
        >
          {({ value, onChange, id }) => (
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <Checkbox
                id={id}
                checked={value}
                onCheckedChange={(next) => onChange(next === true)}
              />
              نشر الاختبار فور إنشائه
            </label>
          )}
        </FormField>
      </div>
    </FormDialog>
  );
}
