import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { useGradeSubmission } from "@/hooks/api/useTeacher";
import type { TeacherSubmission } from "@/api/types/teacher";

/**
 * Mark a submission - `PUT /api/StudentSubmissions/{id}/grade`.
 *
 * The endpoint takes `score` and `totalMarks` as query parameters and no body,
 * so this form is the two numbers and nothing else. Both are integers in the
 * spec, hence the digits-only rules rather than a `type="number"` alone -
 * a number input accepts `1.5` and exponent notation quite happily.
 */
const schema = z
  .object({
    score: z
      .string()
      .trim()
      .refine((v) => /^\d+$/.test(v), "الدرجة رقم صحيح غير سالب"),
    totalMarks: z
      .string()
      .trim()
      .refine(
        (v) => /^\d+$/.test(v) && Number(v) > 0,
        "الدرجة الكلية رقم صحيح أكبر من صفر",
      ),
  })
  /* Checked here rather than on `score` alone: a cross-field rule needs both
     values, and reporting it on `score` is where the teacher will look. */
  .refine((v) => Number(v.score) <= Number(v.totalMarks), {
    path: ["score"],
    message: "الدرجة لا يمكن أن تتجاوز الدرجة الكلية",
  });

type GradeForm = z.infer<typeof schema>;

export function GradeSubmissionDialog({
  submission,
  onOpenChange,
}: {
  /** The row being marked, or null when the dialog is closed. */
  submission: TeacherSubmission | null;
  onOpenChange: (open: boolean) => void;
}) {
  const grade = useGradeSubmission();

  const form = useForm<GradeForm>({
    resolver: zodResolver(schema),
    defaultValues: { score: "", totalMarks: "" },
  });

  /* Seeded from the row so re-marking starts from the current mark rather than
     from blank fields the teacher has to retype. */
  const reset = form.reset;
  useEffect(() => {
    if (!submission) return;
    reset({
      score: String(submission.score ?? 0),
      totalMarks: String(submission.totalMarks ?? 0),
    });
  }, [submission, reset]);

  return (
    <FormDialog
      open={submission !== null}
      onOpenChange={onOpenChange}
      title="مراجعة التسليم"
      description={
        submission
          ? `${submission.title} — ${submission.studentName}`
          : "مراجعة التسليم"
      }
      form={form}
      isPending={grade.isPending}
      error={grade.error}
      submitLabel="حفظ الدرجة"
      onSubmit={(values) => {
        if (!submission) return;
        grade.mutate(
          {
            id: submission.id,
            score: Number(values.score),
            totalMarks: Number(values.totalMarks),
          },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField control={form.control} name="score" label="الدرجة" required>
          {({ id, ...field }) => (
            <Input id={id} type="number" min={0} step={1} dir="ltr" {...field} />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="totalMarks"
          label="الدرجة الكلية"
          required
        >
          {({ id, ...field }) => (
            <Input id={id} type="number" min={1} step={1} dir="ltr" {...field} />
          )}
        </FormField>
      </div>
    </FormDialog>
  );
}
