import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Icon } from "@/components/icons";
import { Form, FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import {
  useAdminProfile,
  useChangeAdminPassword,
  useSiteSettings,
  useUpdateAdminProfile,
  useUpdateSiteSettings,
} from "@/hooks/api/useAdmin";

/**
 * Two-column settings screen: account on one side, site information on the
 * other, with a single save action beneath both - as drawn in the file.
 */

const schema = z
  .object({
    fullName: z.string().min(3, "اكتب الاسم الكامل"),
    accountEmail: z.string().email("بريد إلكتروني غير صالح"),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
    confirmPassword: z.string().optional(),
    siteName: z.string().min(2, "اكتب اسم الموقع"),
    siteEmail: z.string().email("بريد إلكتروني غير صالح"),
    sitePhone: z
      .string()
      .regex(/^\d{9,10}$/, "رقم هاتف غير صالح")
      .or(z.literal("")),
    siteDescription: z.string().max(300, "الوصف طويل جدًا").optional(),
  })
  .refine(
    (v) => !v.newPassword || v.newPassword.length >= 8,
    { path: ["newPassword"], message: "كلمة المرور 8 أحرف على الأقل" },
  )
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  })
  .refine((v) => !v.newPassword || Boolean(v.currentPassword), {
    path: ["currentPassword"],
    message: "أدخل كلمة المرور الحالية",
  });

type SettingsForm = z.infer<typeof schema>;

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);

  const profile = useAdminProfile();
  const site = useSiteSettings();
  const updateProfile = useUpdateAdminProfile();
  const updateSite = useUpdateSiteSettings();
  const changePassword = useChangeAdminPassword();

  const form = useForm<SettingsForm>({
    resolver: zodResolver(schema),
    // Empty to start: the real values arrive asynchronously and are reset in
    // below, so the inputs are never seeded with invented defaults.
    defaultValues: {
      fullName: "",
      accountEmail: "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
      siteName: "",
      siteEmail: "",
      sitePhone: "",
      siteDescription: "",
    },
  });

  /* `reset` once both requests land, so the form starts from what the server
     actually holds. Guarded on `isDirty` so a slow refetch cannot overwrite
     something the admin is part-way through typing. */
  const { reset, formState } = form;
  useEffect(() => {
    if (!profile.data || !site.data || formState.isDirty) return;
    reset({
      fullName: profile.data.fullName,
      accountEmail: profile.data.email,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
      siteName: site.data.siteName,
      siteEmail: site.data.email,
      sitePhone: site.data.phoneNumber ?? "",
      siteDescription: site.data.siteDescription ?? "",
    });
  }, [profile.data, site.data, formState.isDirty, reset]);

  const pending =
    updateProfile.isPending || updateSite.isPending || changePassword.isPending;
  /* Reads and writes both surface here: a failed *load* would otherwise leave
     the form blank with nothing to say why, and saving from blank fields would
     overwrite the real values with empty ones. */
  const error =
    queryFailure(profile) ??
    queryFailure(site) ??
    updateProfile.error ??
    updateSite.error ??
    changePassword.error ??
    null;

  return (
    <Form
      form={form}
      onSubmit={async (values) => {
        setSaved(false);
        try {
          /* Three separate endpoints back this one form, so they are awaited
             together and the flag only flips once all of them succeeded. */
          await Promise.all([
            updateProfile.mutateAsync({
              fullName: values.fullName,
              email: values.accountEmail,
            }),
            updateSite.mutateAsync({
              siteName: values.siteName,
              email: values.siteEmail,
              phoneNumber: values.sitePhone,
              siteDescription: values.siteDescription,
              /* `PUT /AdminSettings/site` replaces the record, and `logoUrl`
                 is part of it. Leaving it out of the body meant saving a
                 phone number or a description silently cleared the site
                 logo. It is sent back unchanged - this form has no way to
                 set it, so it has no business erasing it. */
              logoUrl: site.data?.logoUrl ?? "",
            }),
            ...(values.newPassword
              ? [
                  changePassword.mutateAsync({
                    currentPassword: values.currentPassword,
                    newPassword: values.newPassword,
                    confirmPassword: values.confirmPassword,
                  }),
                ]
              : []),
          ]);
          setSaved(true);
        } catch {
          // Surfaced through `error` below.
        }
      }}
      className="flex flex-col gap-6"
    >
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="border-border bg-card flex flex-col gap-4 rounded-md border p-6">
          <h2 className="text-center text-lg font-semibold">اعدادات الحساب</h2>

          <FormField control={form.control} name="fullName" label="الاسم الكامل" required>
            {(field) => (
              <InputWithIcon icon="students" placeholder="الاسم" {...field} />
            )}
          </FormField>

          <FormField
            control={form.control}
            name="accountEmail"
            label="البريد الالكتروني"
            required
          >
            {(field) => (
              <InputWithIcon
                icon="mail"
                type="email"
                placeholder="admin@gmail.com"
                {...field}
              />
            )}
          </FormField>

          <FormField
            control={form.control}
            name="currentPassword"
            label="كلمة المرور الحالية"
          >
            {(field) => (
              <InputWithIcon
                icon="lock"
                type="password"
                placeholder="••••••••"
                {...field}
              />
            )}
          </FormField>

          <FormField
            control={form.control}
            name="newPassword"
            label="كلمة المرور الجديدة"
            description="اتركها فارغة إذا لم ترغب في التغيير"
          >
            {(field) => (
              <InputWithIcon
                icon="lock"
                type="password"
                placeholder="••••••••"
                {...field}
              />
            )}
          </FormField>

          <FormField
            control={form.control}
            name="confirmPassword"
            label="تأكيد كلمة المرور"
          >
            {(field) => (
              <InputWithIcon
                icon="lock"
                type="password"
                placeholder="••••••••"
                {...field}
              />
            )}
          </FormField>
        </section>

        <section className="border-border bg-card flex flex-col gap-4 rounded-md border p-6">
          <h2 className="text-center text-lg font-semibold">معلومات الموقع</h2>

          <FormField control={form.control} name="siteName" label="اسم الموقع" required>
            {(field) => (
              <InputWithIcon
                icon="students"
                placeholder="منصة التعليم"
                {...field}
              />
            )}
          </FormField>

          <FormField
            control={form.control}
            name="siteEmail"
            label="البريد الالكتروني"
            required
          >
            {(field) => (
              <InputWithIcon
                icon="mail"
                type="email"
                placeholder="admin@gmail.com"
                {...field}
              />
            )}
          </FormField>

          <FormField control={form.control} name="sitePhone" label="رقم الهاتف">
            {(field) => (
              <InputWithIcon
                icon="lock"
                inputMode="numeric"
                placeholder="0597531890"
                {...field}
              />
            )}
          </FormField>

          <FormField control={form.control} name="siteDescription" label="وصف الموقع">
            {(field) => (
              <Textarea
                placeholder="منصة تعليمية متكاملة للتعلم عن بعد"
                {...field}
              />
            )}
          </FormField>

          <div className="flex flex-col gap-2">
            <span className="text-foreground text-base font-medium">
              الشعار
            </span>
            {/* The picker here took a file, showed its name and did nothing
                else: the API exposes no upload route for a site logo, and
                `logoUrl` is a URL the form cannot produce - so a chosen file
                was never sent anywhere and the label was the only thing that
                changed. It reports the stored logo instead, and says plainly
                that changing it is not available. */}
            <div className="border-input flex items-center gap-3 rounded-sm border px-4 py-2">
              <Icon name="upload" size={20} className="text-muted-foreground" />
              <span className="text-muted-foreground truncate text-sm">
                {site.data?.logoUrl
                  ? site.data.logoUrl
                  : "لم يتم رفع شعار بعد"}
              </span>
            </div>
            <p className="text-muted-foreground text-xs">
              رفع الشعار غير متاح حاليًا.
            </p>
          </div>
        </section>
      </div>

      <div className="flex flex-col items-center gap-3">
        <Button
          type="submit"
          size="lg"
          className="w-full max-w-lg"
          disabled={pending}
        >
          {pending ? "جارٍ الحفظ…" : "حفظ التغييرات"}
        </Button>
        {error ? <ErrorState message={error.message} className="py-2" /> : null}
        {saved ? (
          <p role="status" className="text-success text-sm">
            تم حفظ التغييرات
          </p>
        ) : null}
      </div>
    </Form>
  );
}

/**
 * Input with a leading mark inside the field, as every settings row is drawn.
 * The icon sits at the inline-start edge and the text is padded clear of it, so
 * nothing overlaps when the value grows.
 */
function InputWithIcon({
  icon,
  ...props
}: React.ComponentProps<typeof Input> & { icon: Parameters<typeof Icon>[0]["name"] }) {
  return (
    <div className="relative">
      {/* The file puts field marks at the inline-end edge - the left in Arabic -
          matching the search field on the list screens, so the value still
          begins at the reading edge. */}
      <Icon
        name={icon}
        size={18}
        className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
      />
      <Input className="pe-11" {...props} />
    </div>
  );
}
