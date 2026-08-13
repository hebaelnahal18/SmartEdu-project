import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminGuardians,
  useCreateStudent,
  useSchoolClasses,
} from "@/hooks/api/useAdmin";
import { classLabel, NONE } from "@/portals/admin/components/form-options";
import type { StudentDto } from "@/api/types/models";

/**
 * Add a student - `POST /api/Students`, body `StudentDto`.
 *
 * The five fields the spec marks required are required here, and the two it
 * marks nullable are optional: nothing on this form is stricter or looser than
 * the contract. `dateOfBirth` is `date-time` in the spec but a birth date has
 * no time of day, so the control is a date picker and the value is widened to
 * an ISO instant on submit.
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

export function CreateStudentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateStudent();
  /* Both option lists are only needed while the form is open, so neither is
     requested by the page behind it. */
  const classes = useSchoolClasses(open);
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

  const guardianRows = Array.isArray(guardians.data) ? guardians.data : [];

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة طالب"
      description="سيُنشأ سجل طالب جديد. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة الطالب"
      onSubmit={(values) => {
        const body: StudentDto = {
          fullName: values.fullName.trim(),
          studentNumber: values.studentNumber.trim(),
          gradeLevel: values.gradeLevel.trim(),
          className: values.className.trim(),
          /* `date-time` in the spec; the picker gives a bare date. */
          dateOfBirth: new Date(values.dateOfBirth).toISOString(),
          schoolClassId:
            values.schoolClassId === NONE ? null : Number(values.schoolClassId),
          guardianId:
            values.guardianId === NONE ? null : Number(values.guardianId),
        };
        create.mutate(body, { onSuccess: () => onOpenChange(false) });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField control={form.control} name="fullName" label="الاسم الكامل" required>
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

        <FormField control={form.control} name="gradeLevel" label="الصف" required>
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField control={form.control} name="className" label="الشعبة" required>
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="dateOfBirth"
          label="تاريخ الميلاد"
          required
        >
          {({ id, ...field }) => <Input id={id} type="date" dir="ltr" {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="schoolClassId"
          label="الفصل الدراسي"
          description={
            classes.isError ? "تعذر تحميل قائمة الفصول" : "اختياري"
          }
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
    </FormDialog>
  );
}
