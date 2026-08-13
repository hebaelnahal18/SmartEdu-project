import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useCreateAssignment,
  useTeacherClasses,
  useTeacherClassLessons,
} from "@/hooks/api/useTeacher";
import {
  assignmentFields,
  dueDateToInstant,
} from "@/components/forms/assignment-form";
import type { ClassAssignmentCreateDto } from "@/api/types/models";

/**
 * Set an assignment for a class - `POST /api/Assignments/class`, body
 * `ClassAssignmentCreateDto`.
 *
 * The six fields the spec marks required are required here, and the two it
 * marks nullable are optional: nothing on this form is stricter or looser than
 * the contract.
 *
 * `schoolClassId` and `subjectId` are one control rather than two. The teacher
 * does not teach every subject to every class - `/classes` returns the pairs
 * they actually hold - and two independent selects would let them compose a
 * pair that is not theirs, which the server would reject after the fact.
 */
const schema = z.object({
  /**
   * `"schoolClassId:subjectId"` - split on submit.
   *
   * Empty means unanswered, rather than the `NONE` sentinel the admin forms
   * use. Radix refuses `""` as an *item* value but takes it on the root as
   * "unset", and only then does it draw the placeholder - these selects have no
   * "no choice" option to fall back on, so with a sentinel the trigger came up
   * blank and collapsed to its chevron.
   */
  classSubject: z.string().min(1, "اختر الصف والمادة"),
  lessonId: z.string().min(1, "اختر الدرس"),
  ...assignmentFields,
});

type AssignmentForm = z.infer<typeof schema>;

const EMPTY: AssignmentForm = {
  classSubject: "",
  lessonId: "",
  title: "",
  questionsCount: "",
  dueDate: "",
  description: "",
  notes: "",
};

export function CreateAssignmentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateAssignment();
  const classes = useTeacherClasses();

  const form = useForm<AssignmentForm>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  /* Watched rather than read on submit: the lesson list is a request keyed by
     the pair, so the second select cannot be populated until the first is
     answered. `useWatch` rather than `form.watch` - the latter returns a fresh
     function each render, which the React Compiler refuses to memoize. */
  const pair = useWatch({ control: form.control, name: "classSubject" });
  const [classId, subjectId] = pair
    ? pair.split(":").map(Number)
    : [undefined, undefined];
  const lessons = useTeacherClassLessons(classId, subjectId);

  const pairs = classes.data?.classes ?? [];

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة واجب"
      description="سيُسند الواجب إلى كل طلاب الصف المختار. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة الواجب"
      onSubmit={(values) => {
        const body: ClassAssignmentCreateDto = {
          schoolClassId: Number(values.classSubject.split(":")[0]),
          subjectId: Number(values.classSubject.split(":")[1]),
          lessonId: Number(values.lessonId),
          title: values.title.trim(),
          questionsCount: Number(values.questionsCount),
          dueDate: dueDateToInstant(values.dueDate),
          /* Both are nullable in the spec; an untouched textarea is no note,
             not an empty one. */
          description: values.description.trim() || null,
          notes: values.notes.trim() || null,
        };
        create.mutate(body, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          control={form.control}
          name="classSubject"
          label="الصف والمادة"
          required
          description={
            classes.isError
              ? "تعذر تحميل قائمة الصفوف"
              : !classes.isPending && pairs.length === 0
                ? "لا توجد صفوف مسندة إليك"
                : undefined
          }
        >
          {({ value, onChange, id, ...field }) => (
            <Select
              value={value}
              onValueChange={(next) => {
                onChange(next);
                /* The lessons belong to the pair, so a lesson chosen under the
                   previous one is no longer a valid answer. */
                form.setValue("lessonId", "", { shouldValidate: false });
              }}
              disabled={pairs.length === 0}
            >
              {/* `w-full`: the trigger is `w-fit` by default, so before a
                  choice is made there is no text to give it a width and it
                  collapses to its chevron. */}
              <SelectTrigger
                id={id}
                className="w-full"
                aria-invalid={field["aria-invalid"]}
              >
                <SelectValue placeholder="اختر الصف والمادة" />
              </SelectTrigger>
              <SelectContent>
                {pairs.map((c) => (
                  <SelectItem
                    key={`${c.schoolClassId}:${c.subjectId}`}
                    value={`${c.schoolClassId}:${c.subjectId}`}
                  >
                    {`${c.className} - ${c.subjectName}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          control={form.control}
          name="lessonId"
          label="الدرس"
          required
          description={
            !pair
              ? "اختر الصف والمادة أولًا"
              : lessons.isError
                ? "تعذر تحميل قائمة الدروس"
                : lessons.isPending
                  ? "جارٍ تحميل الدروس…"
                  : (lessons.data?.lessons.length ?? 0) === 0
                    ? "لا توجد دروس في هذه المادة"
                    : undefined
          }
        >
          {({ value, onChange, id, ...field }) => (
            <Select
              value={value}
              onValueChange={onChange}
              disabled={(lessons.data?.lessons.length ?? 0) === 0}
            >
              <SelectTrigger
                id={id}
                className="w-full"
                aria-invalid={field["aria-invalid"]}
              >
                <SelectValue placeholder="اختر الدرس" />
              </SelectTrigger>
              <SelectContent>
                {(lessons.data?.lessons ?? []).map((lesson) => (
                  <SelectItem
                    key={lesson.lessonId}
                    value={String(lesson.lessonId)}
                  >
                    {lesson.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField
          control={form.control}
          name="title"
          label="عنوان الواجب"
          required
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="questionsCount"
          label="عدد الأسئلة"
          required
        >
          {({ id, ...field }) => (
            <Input id={id} type="number" min={1} step={1} dir="ltr" {...field} />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="dueDate"
          label="تاريخ التسليم"
          required
        >
          {({ id, ...field }) => (
            <Input id={id} type="date" dir="ltr" {...field} />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="description"
          label="وصف الواجب"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Textarea id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="notes"
          label="ملاحظات للطلاب"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Textarea id={id} {...field} />}
        </FormField>
      </div>
    </FormDialog>
  );
}
