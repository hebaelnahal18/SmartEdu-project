import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/data/QueryBoundary";
import {
  useAssignmentRecord,
  useUpdateAssignment,
} from "@/hooks/api/useAssignments";
import {
  assignmentFields,
  dueDateToInstant,
} from "@/components/forms/assignment-form";
import { isoDateInput } from "@/lib/api-format";
import type { Assignment } from "@/api/types/models";

const schema = z.object(assignmentFields);

type EditForm = z.infer<typeof schema>;

const EMPTY: EditForm = {
  title: "",
  questionsCount: "",
  dueDate: "",
  description: "",
  notes: "",
};

/**
 * Edit an assignment - `PUT /api/Assignments/{id}`, body `Assignment`.
 *
 * Shared by the teacher's assignments table and the admin's: both list
 * different endpoints but edit the same record through the same route, so this
 * is one dialog rather than two that drift.
 *
 * `PUT` replaces the row rather than patching it, and neither list carries
 * `questionsCount`, `teacherId`, `createdAt` or `assignmentGroupId`. So the
 * stored record is read first and the edited fields are laid over it; sending
 * only what this form shows would blank the rest.
 *
 * The class, subject and lesson are not editable. Creation is class-wide
 * (`POST /api/Assignments/class` fans out to every student in it) and nothing
 * in the spec re-targets an assignment that already exists, so moving one
 * between classes here would leave the submissions behind it pointing at
 * students who are no longer assigned.
 */
export function EditAssignmentDialog({
  assignmentId,
  onOpenChange,
}: {
  /** The row being edited, or null when the dialog is closed. */
  assignmentId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const record = useAssignmentRecord(assignmentId ?? undefined);
  const update = useUpdateAssignment();

  const form = useForm<EditForm>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
  });

  /* Seeded once the record lands, not on open: the request is what fills the
     fields. `reset` rather than `setValue` so the form is not dirty from the
     seed itself, and keyed on `data` so reopening on another row reseeds. */
  const reset = form.reset;
  const stored = record.data;
  useEffect(() => {
    if (!stored) return;
    reset({
      title: stored.title ?? "",
      questionsCount:
        typeof stored.questionsCount === "number"
          ? String(stored.questionsCount)
          : "",
      dueDate: isoDateInput(stored.dueDate),
      description: stored.description ?? "",
      notes: stored.notes ?? "",
    });
  }, [stored, reset]);

  return (
    <FormDialog
      open={assignmentId !== null}
      onOpenChange={onOpenChange}
      title="تعديل الواجب"
      description="سيُحدَّث الواجب لكل الطلاب المسند إليهم. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={update.isPending}
      error={update.error}
      submitLabel="حفظ التعديلات"
      onSubmit={(values) => {
        if (!assignmentId || !stored) return;
        const body: Assignment = {
          /* Everything the form does not show is carried over untouched - see
             the note above on `PUT` replacing rather than patching. */
          ...stored,
          title: values.title.trim(),
          questionsCount: Number(values.questionsCount),
          dueDate: dueDateToInstant(values.dueDate),
          description: values.description.trim() || null,
          notes: values.notes.trim() || null,
        };
        update.mutate(
          { id: assignmentId, body },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    >
      {record.isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-11 rounded-sm" />
          <Skeleton className="h-11 rounded-sm" />
          <Skeleton className="h-28 rounded-sm" />
        </div>
      ) : record.isError ? (
        <ErrorState message={record.error.message} className="py-6" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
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
              <Input
                id={id}
                type="number"
                min={1}
                step={1}
                dir="ltr"
                {...field}
              />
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
      )}
    </FormDialog>
  );
}
