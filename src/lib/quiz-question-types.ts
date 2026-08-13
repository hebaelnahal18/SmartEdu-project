/**
 * Question types, as the API stores them.
 *
 * The value is the API's own (`MultipleChoice`) and only the label is
 * translated: `questionType` is the field the student's quiz renderer switches
 * on, so an Arabic label saved into it would not match anything on either side.
 *
 * Shared between the teacher's quiz builder and the admin's question form so
 * the two cannot offer different sets - a type one portal can create and the
 * other cannot display is a question that renders as nothing.
 */
export const QUESTION_TYPES = [
  { value: "MultipleChoice", label: "اختيار من متعدد" },
  { value: "TrueFalse", label: "صح أو خطأ" },
] as const;

/** Arabic label for an API question type, falling back to whatever it sent. */
export function questionTypeLabel(value: string): string {
  const found = QUESTION_TYPES.find((type) => type.value === value);
  return found ? found.label : value;
}
