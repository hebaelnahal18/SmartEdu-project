import { useEffect } from "react";
import { useForm } from "react-hook-form";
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
import { useAddQuizQuestion } from "@/hooks/api/useAdmin";
import { QUESTION_TYPES } from "@/lib/quiz-question-types";
import type { QuestionCreateDto } from "@/api/types/models";

/**
 * Add a question to a quiz - `POST /api/Quizzes/question`.
 *
 * The question only. Its answers are a separate route keyed by a question id
 * this call does not report back, so a question created here arrives without
 * options - the dialog says so rather than letting an admin believe they have
 * authored a complete multiple-choice question. Filling the options in is the
 * teacher's quiz builder, whose `/TeacherDashboard` route takes the question
 * and its answers in one body.
 *
 * `mark` is bounded 1-100 by the spec.
 */
const schema = z.object({
  questionText: z.string().trim().min(2, "أدخل نص السؤال"),
  questionType: z.string().min(1, "اختر نوع السؤال"),
  mark: z
    .string()
    .trim()
    .refine(
      (v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 100,
      "الدرجة بين ١ و١٠٠",
    ),
});

type QuestionForm = z.infer<typeof schema>;

export type QuizTarget = { quizId: number; quizTitle: string };

export function AddQuizQuestionDialog({
  quiz,
  onOpenChange,
}: {
  /** The quiz being added to, or null when the dialog is closed. */
  quiz: QuizTarget | null;
  onOpenChange: (open: boolean) => void;
}) {
  const add = useAddQuizQuestion();

  const form = useForm<QuestionForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      questionText: "",
      questionType: QUESTION_TYPES[0].value,
      mark: "1",
    },
  });

  /* Re-seeded per quiz rather than left to `FormDialog`'s reset-on-close: the
     defaults here are real starting values (one mark, multiple choice), not
     empty strings, so a stale reset would leave the type unset. */
  const reset = form.reset;
  useEffect(() => {
    if (!quiz) return;
    reset({
      questionText: "",
      questionType: QUESTION_TYPES[0].value,
      mark: "1",
    });
  }, [quiz, reset]);

  return (
    <FormDialog
      open={quiz !== null}
      onOpenChange={onOpenChange}
      title="إضافة سؤال"
      description={
        quiz
          ? `${quiz.quizTitle} — يُضاف السؤال بلا خيارات، وتُضاف خياراته من بوابة المعلم.`
          : "إضافة سؤال"
      }
      form={form}
      isPending={add.isPending}
      error={add.error}
      submitLabel="إضافة السؤال"
      onSubmit={(values) => {
        if (!quiz) return;
        const body: QuestionCreateDto = {
          quizId: quiz.quizId,
          questionText: values.questionText.trim(),
          questionType: values.questionType,
          mark: Number(values.mark),
        };
        add.mutate(body, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="questionText"
          label="نص السؤال"
          required
        >
          {({ id, ...field }) => <Textarea id={id} {...field} />}
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="questionType"
            label="نوع السؤال"
            required
          >
            {({ value, onChange, id, ...field }) => (
              <Select value={value} onValueChange={onChange}>
                <SelectTrigger
                  id={id}
                  className="w-full"
                  aria-invalid={field["aria-invalid"]}
                >
                  <SelectValue placeholder="اختر النوع" />
                </SelectTrigger>
                <SelectContent>
                  {QUESTION_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>

          <FormField control={form.control} name="mark" label="الدرجة" required>
            {({ id, ...field }) => (
              <Input
                id={id}
                type="number"
                min={1}
                max={100}
                step={1}
                dir="ltr"
                {...field}
              />
            )}
          </FormField>
        </div>
      </div>
    </FormDialog>
  );
}
