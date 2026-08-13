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
  useAdminTeacherRecord,
  useUpdateTeacher,
} from "@/hooks/api/useAdmin";
import type { Teacher } from "@/api/types/models";

/**
 * Edit a teacher - `PUT /api/Teachers/{id}`, body `Teacher`.
 *
 * The route takes the whole entity rather than an update DTO, so the record is
 * read first and the four editable fields are laid over it: `id`, `createdAt`
 * and `appUserId` all travel back untouched, and `appUserId` in particular is
 * the link to the login account - sending it absent would sever it.
 *
 * Two fields the create form asks for are not here, because `Teacher` does not
 * carry them: `identifier` (the login identifier, fixed once the account
 * exists) and `schoolClassId` (the spec offers no route that reassigns a
 * teacher's class). `status` is on the entity but is carried through rather
 * than edited - the API publishes no enum for it, so a free-text box would let
 * an admin store a value nothing else recognises.
 */
const schema = z.object({
  fullName: z.string().trim().min(2, "أدخل الاسم الكامل"),
  email: z.string().trim().email("أدخل بريدًا إلكترونيًا صحيحًا"),
  specialization: z.string().trim().min(1, "أدخل التخصص"),
  phoneNumber: z.string(),
});

type TeacherForm = z.infer<typeof schema>;

export function EditTeacherDialog({
  teacherId,
  onOpenChange,
}: {
  /** The row being edited, or null when the dialog is closed. */
  teacherId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const record = useAdminTeacherRecord(teacherId ?? undefined);
  const update = useUpdateTeacher();

  const form = useForm<TeacherForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      email: "",
      specialization: "",
      phoneNumber: "",
    },
  });

  const reset = form.reset;
  const stored = record.data;
  useEffect(() => {
    if (!stored) return;
    reset({
      fullName: stored.fullName ?? "",
      email: stored.email ?? "",
      specialization: stored.specialization ?? "",
      phoneNumber: stored.phoneNumber ?? "",
    });
  }, [stored, reset]);

  return (
    <FormDialog
      open={teacherId !== null}
      onOpenChange={onOpenChange}
      title="تعديل معلم"
      description="رقم الهوية والفصل الدراسي غير قابلين للتعديل. الحقول المعلَّمة بنجمة مطلوبة."
      form={form}
      isPending={update.isPending}
      error={update.error}
      submitLabel="حفظ التعديلات"
      onSubmit={(values) => {
        if (!teacherId || !stored) return;
        const body: Teacher = {
          // Everything the form does not show travels back as it came.
          ...stored,
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          specialization: values.specialization.trim(),
          phoneNumber: values.phoneNumber.trim() || null,
        };
        update.mutate(
          { id: teacherId, body },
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
            name="specialization"
            label="التخصص"
            required
          >
            {({ id, ...field }) => <Input id={id} {...field} />}
          </FormField>

          <FormField
            control={form.control}
            name="phoneNumber"
            label="رقم الهاتف"
            description="اختياري"
          >
            {({ id, ...field }) => <Input id={id} dir="ltr" {...field} />}
          </FormField>
        </div>
      )}
    </FormDialog>
  );
}
