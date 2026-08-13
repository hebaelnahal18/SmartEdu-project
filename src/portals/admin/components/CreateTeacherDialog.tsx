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
import { useCreateTeacher, useSchoolClasses } from "@/hooks/api/useAdmin";
import { classLabel, NONE } from "@/portals/admin/components/form-options";
import type { TeacherCreateDto } from "@/api/types/models";

/**
 * Add a teacher - `POST /api/Teachers`, body `TeacherCreateDto`.
 *
 * Note which fields the spec marks required: `fullName`, `email`, `identifier`,
 * `specialization` **and `schoolClassId`**. The class is not optional here the
 * way it is on a student, so the select has no "none" entry and the form will
 * not submit without one - if the class list fails to load, the reason is shown
 * on the field rather than the admin being left with a submit that silently
 * posts an invalid body.
 *
 * `status` is nullable in the spec and is left to the server's own default: the
 * API publishes no enum for it, and a free-text box on a field the backend
 * validates against a fixed set is a 400 waiting to happen.
 */
const schema = z.object({
  fullName: z.string().trim().min(2, "أدخل الاسم الكامل"),
  email: z.string().trim().email("أدخل بريدًا إلكترونيًا صحيحًا"),
  identifier: z.string().trim().min(1, "أدخل رقم الهوية"),
  specialization: z.string().trim().min(1, "أدخل التخصص"),
  schoolClassId: z.string().refine((v) => v !== NONE, "اختر الفصل الدراسي"),
  phoneNumber: z.string(),
});

type TeacherForm = z.infer<typeof schema>;

export function CreateTeacherDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateTeacher();
  const classes = useSchoolClasses(open);

  const form = useForm<TeacherForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      identifier: "",
      specialization: "",
      schoolClassId: NONE,
      phoneNumber: "",
    },
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة معلم"
      description="سيُنشأ سجل معلم جديد. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة المعلم"
      onSubmit={(values) => {
        const body: TeacherCreateDto = {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          identifier: values.identifier.trim(),
          specialization: values.specialization.trim(),
          schoolClassId: Number(values.schoolClassId),
          // Nullable in the spec: an empty box is "not given", not "".
          phoneNumber: values.phoneNumber.trim() || null,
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
          name="email"
          label="البريد الإلكتروني"
          required
        >
          {({ id, ...field }) => (
            <Input id={id} type="email" dir="ltr" {...field} />
          )}
        </FormField>

        <FormField
          control={form.control}
          name="identifier"
          label="رقم الهوية"
          required
        >
          {({ id, ...field }) => <Input id={id} dir="ltr" {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="specialization"
          label="التخصص"
          required
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="schoolClassId"
          label="الفصل الدراسي"
          required
          description={classes.isError ? "تعذر تحميل قائمة الفصول" : undefined}
        >
          {({ value, onChange, id, ...field }) => (
            <Select value={value} onValueChange={onChange}>
              <SelectTrigger id={id} aria-invalid={field["aria-invalid"]}>
                <SelectValue placeholder="اختر الفصل" />
              </SelectTrigger>
              <SelectContent>
                {(classes.data ?? []).map((room) => (
                  <SelectItem key={room.id} value={String(room.id)}>
                    {classLabel(room)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </FormField>

        <FormField control={form.control} name="phoneNumber" label="رقم الهاتف">
          {({ id, ...field }) => <Input id={id} dir="ltr" {...field} />}
        </FormField>
      </div>
    </FormDialog>
  );
}
