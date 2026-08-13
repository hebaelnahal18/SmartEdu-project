import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/data/QueryBoundary";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminGuardians,
  useAdminStudentRecord,
  useSchoolClasses,
  useUpdateStudent,
} from "@/hooks/api/useAdmin";
import { classLabel, NONE } from "@/portals/admin/components/form-options";
import { isoDateInput } from "@/lib/api-format";
import type { StudentDto } from "@/api/types/models";

/**
 * Edit a student - `PUT /api/Students/{id}`, body `StudentDto`.
 *
 * The same body the create route takes, and it replaces rather than patches -
 * so the two fields the table does not show (`dateOfBirth`, `guardianId`) have
 * to come from somewhere or the save would clear them. `GET /api/Students/{id}`
 * is the only endpoint that reports both, so the form seeds from it.
 *
 * Field rules are the create form's, for the reason given there: nothing here
 * is stricter or looser than the contract.
 */
const schema = z.object({
  fullName: z.string().trim().min(2, "أدخل الاسم الكامل"),
  studentNumber: z.string().trim().min(1, "أدخل رقم الطالب"),
  gradeLevel: z.string().trim().min(1, "أدخل الصف"),
  className: z.string().trim().min(1, "أدخل الشعبة"),
  dateOfBirth: z.string().min(1, "أدخل تاريخ الميلاد"),
  schoolClassId: z.string(),
  guardianId: z.string(),
});

type StudentForm = z.infer<typeof schema>;

export function EditStudentDialog({
  studentId,
  onOpenChange,
}: {
  /** The row being edited, or null when the dialog is closed. */
  studentId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const record = useAdminStudentRecord(studentId ?? undefined);
  const update = useUpdateStudent();
  const classes = useSchoolClasses(studentId !== null);
  const guardians = useAdminGuardians();

  const form = useForm<StudentForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      studentNumber: "",
      gradeLevel: "",
      className: "",
      dateOfBirth: "",
      schoolClassId: NONE,
      guardianId: NONE,
    },
  });

  const reset = form.reset;
  const stored = record.data;
  useEffect(() => {
    if (!stored) return;
    reset({
      fullName: stored.fullName ?? "",
      studentNumber: stored.studentNumber ?? "",
      gradeLevel: stored.gradeLevel ?? "",
      className: stored.className ?? "",
      dateOfBirth: isoDateInput(stored.dateOfBirth),
      schoolClassId:
        typeof stored.schoolClassId === "number"
          ? String(stored.schoolClassId)
          : NONE,
      guardianId:
        typeof stored.guardianId === "number" ? String(stored.guardianId) : NONE,
    });
  }, [stored, reset]);

  const guardianRows = Array.isArray(guardians.data) ? guardians.data : [];

  return (
    <FormDialog
      open={studentId !== null}
      onOpenChange={onOpenChange}
      title="تعديل طالب"
      description="سيُحدَّث سجل الطالب. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={update.isPending}
      error={update.error}
      submitLabel="حفظ التعديلات"
      onSubmit={(values) => {
        if (!studentId) return;
        const body: StudentDto = {
          fullName: values.fullName.trim(),
          studentNumber: values.studentNumber.trim(),
          gradeLevel: values.gradeLevel.trim(),
          className: values.className.trim(),
          dateOfBirth: new Date(values.dateOfBirth).toISOString(),
          schoolClassId:
            values.schoolClassId === NONE ? null : Number(values.schoolClassId),
          guardianId:
            values.guardianId === NONE ? null : Number(values.guardianId),
        };
        update.mutate(
          { id: studentId, body },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    >
      {record.isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-11 rounded-sm" />
          <Skeleton className="h-11 rounded-sm" />
          <Skeleton className="h-11 rounded-sm" />
        </div>
      ) : record.isError ? (
        <ErrorState message={record.error.message} className="py-6" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="fullName"
            label="الاسم الكامل"
            required
          >
            {({ id, ...field }) => <Input id={id} {...field} />}
          </FormField>

          <FormField
            control={form.control}
            name="studentNumber"
            label="رقم الطالب"
            required
          >
            {({ id, ...field }) => <Input id={id} dir="ltr" {...field} />}
          </FormField>

          <FormField
            control={form.control}
            name="gradeLevel"
            label="الصف"
            required
          >
            {({ id, ...field }) => <Input id={id} {...field} />}
          </FormField>

          <FormField
            control={form.control}
            name="className"
            label="الشعبة"
            required
          >
            {({ id, ...field }) => <Input id={id} {...field} />}
          </FormField>

          <FormField
            control={form.control}
            name="dateOfBirth"
            label="تاريخ الميلاد"
            required
          >
            {({ id, ...field }) => (
              <Input id={id} type="date" dir="ltr" {...field} />
            )}
          </FormField>

          <FormField
            control={form.control}
            name="schoolClassId"
            label="الفصل الدراسي"
            description={classes.isError ? "تعذر تحميل قائمة الفصول" : "اختياري"}
          >
            {({ value, onChange, id, ...field }) => (
              <Select value={value} onValueChange={onChange}>
                <SelectTrigger id={id} aria-invalid={field["aria-invalid"]}>
                  <SelectValue placeholder="بدون فصل" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>بدون فصل</SelectItem>
                  {(classes.data ?? []).map((room) => (
                    <SelectItem key={room.id} value={String(room.id)}>
                      {classLabel(room)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>

          <FormField
            control={form.control}
            name="guardianId"
            label="ولي الأمر"
            description={
              guardians.isError ? "تعذر تحميل قائمة أولياء الأمور" : "اختياري"
            }
            className="sm:col-span-2"
          >
            {({ value, onChange, id, ...field }) => (
              <Select value={value} onValueChange={onChange}>
                <SelectTrigger id={id} aria-invalid={field["aria-invalid"]}>
                  <SelectValue placeholder="بدون ولي أمر" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>بدون ولي أمر</SelectItem>
                  {guardianRows
                    .filter((g) => typeof g.id === "number")
                    .map((g) => (
                      <SelectItem key={g.id} value={String(g.id)}>
                        {g.fullName || `#${g.id}`}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
        </div>
      )}
    </FormDialog>
  );
}
