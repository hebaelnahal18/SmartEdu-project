import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useAdminStudents, useCreateGuardian } from "@/hooks/api/useAdmin";
import type { GuardianCreateDto } from "@/api/types/models";

/**
 * Add a guardian - `POST /api/Guardians`, body `GuardianCreateDto`.
 *
 * Five required fields (`fullName`, `identifier`, `email`, `phoneNumber`,
 * `relationshipToStudent`), an optional address, and `studentIds` - the
 * children to link the account to.
 *
 * `studentIds` is a list of real student ids, so it is chosen from the admin
 * student list rather than typed. That list is already the students screen's
 * own query, so opening this from there costs nothing; opening it from the
 * guardians screen fetches it once.
 *
 * `status` is nullable and left to the server's default, for the reason spelled
 * out on the teacher form: the API publishes no enum for it.
 */
const schema = z.object({
  fullName: z.string().trim().min(2, "أدخل الاسم الكامل"),
  identifier: z.string().trim().min(1, "أدخل رقم الهوية"),
  email: z.string().trim().email("أدخل بريدًا إلكترونيًا صحيحًا"),
  phoneNumber: z.string().trim().min(6, "أدخل رقم هاتف صحيح"),
  relationshipToStudent: z.string().trim().min(2, "أدخل صلة القرابة"),
  address: z.string(),
  studentIds: z.array(z.number()),
});

type GuardianForm = z.infer<typeof schema>;

export function CreateGuardianDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const create = useCreateGuardian();
  const students = useAdminStudents();

  const form = useForm<GuardianForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      identifier: "",
      email: "",
      phoneNumber: "",
      relationshipToStudent: "",
      address: "",
      studentIds: [],
    },
  });

  const rows = students.data?.students ?? [];

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="إضافة ولي أمر"
      description="سيُنشأ حساب ولي أمر ويُربط بالطلاب المحددين. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={create.isPending}
      error={create.error}
      submitLabel="إضافة ولي الأمر"
      onSubmit={(values) => {
        const body: GuardianCreateDto = {
          fullName: values.fullName.trim(),
          identifier: values.identifier.trim(),
          email: values.email.trim(),
          phoneNumber: values.phoneNumber.trim(),
          relationshipToStudent: values.relationshipToStudent.trim(),
          address: values.address.trim() || null,
          // An empty list is sent as null, not `[]`: the field is nullable and
          // "no children yet" is an absence, not an empty selection.
          studentIds: values.studentIds.length > 0 ? values.studentIds : null,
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
          name="identifier"
          label="رقم الهوية"
          required
        >
          {({ id, ...field }) => <Input id={id} dir="ltr" {...field} />}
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
          name="phoneNumber"
          label="رقم الهاتف"
          required
        >
          {({ id, ...field }) => <Input id={id} dir="ltr" {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="relationshipToStudent"
          label="صلة القرابة"
          required
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField control={form.control} name="address" label="العنوان">
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>
      </div>

      <FormField
        control={form.control}
        name="studentIds"
        label="الطلاب المرتبطون"
        className="mt-4"
        description={
          students.isError
            ? "تعذر تحميل قائمة الطلاب"
            : rows.length === 0
              ? "لا يوجد طلاب لربطهم بعد"
              : "اختياري - يمكن ربط الطلاب لاحقًا"
        }
      >
        {({ value, onChange }) => (
          /* A checkbox list rather than a multi-select: the set is small, and
             every choice stays visible instead of collapsing into a summary
             line the admin has to reopen to check. */
          <ul className="border-border max-h-48 overflow-y-auto rounded-sm border p-1">
            {rows.map((student) => {
              const checked = value.includes(student.studentId);
              return (
                <li key={student.studentId}>
                  <label className="hover:bg-muted flex cursor-pointer items-center gap-3 rounded-xs p-2 text-sm">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(next) =>
                        onChange(
                          next === true
                            ? [...value, student.studentId]
                            : value.filter((id) => id !== student.studentId),
                        )
                      }
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {student.fullName}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {student.studentNumber}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </FormField>
    </FormDialog>
  );
}
