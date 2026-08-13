import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/input";
import { useUpdateGuardian } from "@/hooks/api/useAdmin";
import type { GuardianRow } from "@/api/types/admin";
import type { GuardianUpdateDto } from "@/api/types/models";

/**
 * Edit a guardian - `PUT /api/Guardians/{id}`, body `GuardianUpdateDto`.
 *
 * The update DTO is not the create DTO: it drops `identifier` and
 * `studentIds`, so neither the login identifier nor the linked children can be
 * changed here - the spec offers no route that re-links them. The five fields
 * it does carry are all nullable, but a guardian record with no name or no
 * phone number is not a record, so the form asks for the same four the create
 * form does and leaves the address optional.
 *
 * `status` is left untouched rather than exposed. The API publishes no enum for
 * it, so a free-text box would let an admin type a value the rest of the
 * product does not recognise; the stored value is carried through unchanged.
 *
 * Seeded from the row rather than from `GET /api/Guardians/{id}`: the list
 * already carries every field this form edits, and that route declares no
 * response schema at all.
 */
const schema = z.object({
  fullName: z.string().trim().min(2, "أدخل الاسم الكامل"),
  email: z.string().trim().email("أدخل بريدًا إلكترونيًا صحيحًا"),
  phoneNumber: z.string().trim().min(6, "أدخل رقم هاتف صحيح"),
  relationshipToStudent: z.string().trim().min(2, "أدخل صلة القرابة"),
  address: z.string(),
});

type GuardianForm = z.infer<typeof schema>;

export function EditGuardianDialog({
  guardian,
  onOpenChange,
}: {
  /** The row being edited, or null when the dialog is closed. */
  guardian: GuardianRow | null;
  onOpenChange: (open: boolean) => void;
}) {
  const update = useUpdateGuardian();

  const form = useForm<GuardianForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
      relationshipToStudent: "",
      address: "",
    },
  });

  const reset = form.reset;
  useEffect(() => {
    if (!guardian) return;
    reset({
      fullName: guardian.fullName ?? "",
      email: guardian.email ?? "",
      phoneNumber: guardian.phoneNumber ?? "",
      relationshipToStudent: guardian.relationshipToStudent ?? "",
      address: guardian.address ?? "",
    });
  }, [guardian, reset]);

  return (
    <FormDialog
      open={guardian !== null}
      onOpenChange={onOpenChange}
      title="تعديل ولي أمر"
      description="رقم الهوية والطلاب المرتبطون غير قابلين للتعديل. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={update.isPending}
      error={update.error}
      submitLabel="حفظ التعديلات"
      onSubmit={(values) => {
        if (typeof guardian?.id !== "number") return;
        const body: GuardianUpdateDto = {
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          phoneNumber: values.phoneNumber.trim(),
          relationshipToStudent: values.relationshipToStudent.trim(),
          address: values.address.trim() || null,
          /* Carried through, not edited - see the note above on the missing
             enum. Sending `null` would clear a status the admin never saw. */
          status: guardian.status ?? null,
        };
        update.mutate(
          { id: guardian.id, body },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    >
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

        <FormField
          control={form.control}
          name="address"
          label="العنوان"
          description="اختياري"
          className="sm:col-span-2"
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>
      </div>
    </FormDialog>
  );
}
