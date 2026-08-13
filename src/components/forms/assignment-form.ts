import { z } from "zod";

/**
 * The fields an assignment's create and edit forms have in common.
 *
 * Both forms validate the same five things and must reject them with the same
 * words, so the rules live here rather than being retyped twice and drifting on
 * the first wording change. The create form adds the class, subject and lesson;
 * the edit form cannot move an assignment between classes, because `POST
 * /api/Assignments/class` assigns to a whole class and there is no endpoint for
 * re-targeting one that already exists.
 */
export const assignmentFields = {
  title: z.string().trim().min(2, "أدخل عنوان الواجب"),
  questionsCount: z
    .string()
    .trim()
    .refine(
      (v) => /^\d+$/.test(v) && Number(v) > 0,
      "عدد الأسئلة رقم صحيح أكبر من صفر",
    ),
  dueDate: z
    .string()
    .min(1, "أدخل تاريخ التسليم")
    .refine((v) => !Number.isNaN(new Date(v).getTime()), "تاريخ غير صالح"),
  description: z.string(),
  notes: z.string(),
};

/**
 * A `<input type="date">` value widened to the instant the spec wants.
 *
 * The end of the chosen day, not its midnight: a واجب due on the 20th is due
 * *through* the 20th, and midnight would mark it late before the day the
 * teacher picked had started.
 */
export function dueDateToInstant(value: string): string {
  return new Date(`${value}T23:59:59`).toISOString();
}

/* The inverse - a stored instant back to a date input value - is
   `isoDateInput` in `@/lib/api-format`, shared with the admin edit forms. */
