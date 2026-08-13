import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary, ErrorState } from "@/components/data/QueryBoundary";
import { cn } from "@/lib/utils";
import {
  useChangeTeacherPassword,
  useTeacherSettings,
  useUpdateTeacherProfile,
} from "@/hooks/api/useTeacher";
import type { TeacherSettings } from "@/api/types/teacher";
import { displayDate } from "@/lib/api-format";

/**
 * Teacher account settings.
 *
 * Every value on this screen is read from `/api/TeacherDashboard/settings`.
 *
 * Only two things can be written back: the profile (`PUT .../profile`) and the
 * password (`PUT .../change-password`). Swagger exposes no endpoint for the
 * notification, privacy, language, appearance or two-factor toggles, so those
 * stay local to the session and are reported as a gap rather than posted to an
 * invented route.
 *
 * The appearance picker is a radio group - light and dark are mutually
 * exclusive - rather than two independently clickable cards.
 */

/** Mirrors `ChangeTeacherPasswordDto`, plus the confirmation rule. */
const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "أدخل كلمة المرور الحالية"),
    newPassword: z.string().min(8, "كلمة المرور الجديدة 8 أحرف على الأقل"),
    confirmPassword: z.string().min(1, "أعد إدخال كلمة المرور الجديدة"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });

type PasswordValues = z.infer<typeof passwordSchema>;

/* The endpoint replaces the whole profile, so every field is sent on every
   save and each one has to be valid. A blank name or email is what silently
   wipes the record. */
const profileSchema = z.object({
  fullName: z.string().trim().min(2, "أدخل الاسم الكامل"),
  email: z.string().trim().email("أدخل بريدًا إلكترونيًا صحيحًا"),
  phoneNumber: z
    .string()
    .trim()
    .min(6, "أدخل رقم هاتف صحيح")
    .regex(/^[0-9+\-\s()]+$/, "أدخل رقم هاتف صحيح"),
  specialization: z.string().trim().min(2, "أدخل المادة"),
});

type ProfileValues = z.infer<typeof profileSchema>;

/** Edit the four fields `PUT /api/TeacherDashboard/profile` writes. */
function ProfileForm({
  profile,
  onDone,
}: {
  profile: TeacherSettings["profile"];
  onDone: () => void;
}) {
  const update = useUpdateTeacherProfile();
  const saving = useRef(false);
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile.fullName,
      email: profile.email,
      phoneNumber: profile.phoneNumber,
      specialization: profile.specialization,
    },
  });

  const fields = [
    { name: "fullName", label: "الاسم الكامل", ltr: false },
    { name: "email", label: "البريد الإلكتروني", ltr: true },
    { name: "phoneNumber", label: "الهاتف", ltr: true },
    { name: "specialization", label: "المادة", ltr: false },
  ] as const;

  const runSubmit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values);
      onDone();
    } catch {
      /* reported through `update.error` below */
    }
  });

  return (
    <form
      className="mt-4 flex flex-col gap-3"
      /* The latch is read here, in the DOM event handler, rather than inside
         the submit callback: `disabled` cannot stop a second submit raised in
         the same tick, and a ref must not be touched during render. */
      onSubmit={(event) => {
        if (saving.current) {
          event.preventDefault();
          return;
        }
        saving.current = true;
        void runSubmit(event).finally(() => {
          saving.current = false;
        });
      }}
    >
      {fields.map((field) => {
        const error = form.formState.errors[field.name];
        return (
          <div key={field.name} className="flex flex-col gap-1.5">
            <label
              htmlFor={`teacher-${field.name}`}
              className="text-sm font-medium"
            >
              {field.label}
            </label>
            <Input
              id={`teacher-${field.name}`}
              dir={field.ltr ? "ltr" : undefined}
              aria-invalid={error ? true : undefined}
              {...form.register(field.name)}
            />
            {error ? (
              <p className="text-destructive text-xs" role="alert">
                {error.message}
              </p>
            ) : null}
          </div>
        );
      })}

      {update.isError ? (
        <p className="text-destructive text-xs" role="alert">
          {update.error.message}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <Button type="submit" size="xs" disabled={update.isPending}>
          {update.isPending ? "جارٍ الحفظ…" : "حفظ"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={update.isPending}
          onClick={onDone}
        >
          إلغاء
        </Button>
      </div>
    </form>
  );
}

export default function TeacherSettingsPage() {
  const query = useTeacherSettings();

  return (
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الاعدادات" />
      <h2 className="text-xl font-semibold">الاعدادات</h2>

      <QueryBoundary
        query={query}
        fallback={
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <Skeleton className="h-96 rounded-md" />
            <Skeleton className="h-96 rounded-md" />
          </div>
        }
      >
        {(data) => <SettingsBody data={data} />}
      </QueryBoundary>
    </div>
  );
}

const NOTIFICATIONS = [
  { id: "messages", label: "الرسائل" },
  { id: "homework", label: "الواجبات" },
  { id: "announcements", label: "الإعلانات" },
  { id: "calendar", label: "تذكيرات التقويم" },
  { id: "submissions", label: "تسليمات الطلاب" },
] as const;

const PRIVACY = [
  {
    id: "visibility",
    label: "ظهور الملف الشخصي",
    detail: "السماح للمعلمين والمسؤولين بعرض ملفك الشخصي",
  },
  {
    id: "email",
    label: "خصوصية البريد الإلكتروني",
    detail: "إخفاء بريدك الإلكتروني عن أولياء الأمور والطلاب",
  },
  {
    id: "data",
    label: "مشاركة البيانات",
    detail: "مشاركة إحصائيات الأداء المجهولة مع شبكة أورا",
  },
] as const;

function SettingsBody({ data }: { data: TeacherSettings }) {
  // Seeded from the API, then local: nothing persists these (see the note
  // above), so they are session-scoped preferences.
  const [notifications, setNotifications] = useState({
    messages: data.notificationSettings.messages,
    homework: data.notificationSettings.assignments,
    announcements: data.notificationSettings.announcements,
    calendar: data.notificationSettings.calendarReminders,
    submissions: data.notificationSettings.studentSubmissions,
  });
  const [privacy, setPrivacy] = useState({
    visibility: data.privacy.showProfile,
    email: data.privacy.emailPrivacy,
    data: data.privacy.dataSharing,
  });
  const [twoFactor, setTwoFactor] = useState(
    data.accountSettings.twoFactorEnabled,
  );
  const [theme, setTheme] = useState<"light" | "dark">(
    data.appearance.theme.toLowerCase() === "dark" ? "dark" : "light",
  );
  const [changing, setChanging] = useState(false);
  const [editing, setEditing] = useState(false);

  const changePassword = useChangeTeacherPassword();
  const form = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      {/* Secondary column first in DOM so it sits at the inline-end edge. */}
      <div className="order-2 flex flex-col gap-4 xl:order-1">
        <Panel title="إعدادات الإشعارات">
          <ul className="flex flex-col">
            {NOTIFICATIONS.map((item, i) => (
              <li
                key={item.id}
                className={cn(
                  "flex items-center justify-between gap-3 py-3",
                  i > 0 && "border-border border-t",
                )}
              >
                <span className="text-base">{item.label}</span>
                <Switch
                  checked={notifications[item.id]}
                  onCheckedChange={(v) =>
                    setNotifications((prev) => ({ ...prev, [item.id]: v }))
                  }
                  aria-label={item.label}
                />
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="المظهر">
          <div
            role="radiogroup"
            aria-label="مظهر الواجهة"
            className="grid grid-cols-2 gap-3"
          >
            {(
              [
                { value: "light", label: "الوضع الفاتح", preview: "bg-white" },
                {
                  value: "dark",
                  label: "الوضع الداكن",
                  preview: "bg-brand-ink",
                },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={theme === option.value}
                onClick={() => setTheme(option.value)}
                className={cn(
                  "flex flex-col gap-2 rounded-sm border-2 p-3 text-start transition-colors",
                  "focus-visible:ring-ring outline-none focus-visible:ring-2",
                  theme === option.value
                    ? "border-primary"
                    : "border-border hover:border-primary/40",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm">{option.label}</span>
                  <span
                    className={cn(
                      "size-3 shrink-0 rounded-full border-2",
                      theme === option.value
                        ? "border-primary bg-primary"
                        : "border-border",
                    )}
                    aria-hidden
                  />
                </span>
                <span
                  className={cn(
                    "border-border h-10 rounded-xs border",
                    option.preview,
                  )}
                  aria-hidden
                />
              </button>
            ))}
          </div>

          {/* The picker is in the frame, so it stays. The dark theme is not:
              the file has no dark screen for any portal, and no dark token
              ramp exists, so choosing it cannot change anything yet. Saying so
              is better than a control that silently does nothing. */}
          {theme === "dark" ? (
            <p className="text-muted-foreground mt-3 text-xs" role="status">
              الوضع الداكن غير متاح بعد
            </p>
          ) : null}
        </Panel>
      </div>

      <div className="order-1 flex flex-col gap-4 xl:order-2">
        <section className="border-border bg-card rounded-md border p-5">
          <div className="flex items-center gap-3">
            <Avatar className="size-14">
              {data.profile.imageUrl ? (
                <AvatarImage src={data.profile.imageUrl} alt="" />
              ) : null}
              <AvatarFallback>
                {data.profile.fullName.slice(0, 2) || "؟"}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 text-start">
              <p className="text-lg font-semibold">
                {data.profile.fullName || "—"}
              </p>
              {/* `dir="ltr"` on this <p> would order the address correctly and
                  then align the whole line left, because `text-align: start`
                  resolves against the element's OWN direction. The paragraph
                  stays RTL so it keeps sitting under the name, and <bdi>
                  isolates just the address so its Latin run is never reordered
                  by the surrounding Arabic. */}
              <p className="text-muted-foreground text-sm">
                <bdi>{data.profile.email || "—"}</bdi>
              </p>
            </div>
          </div>

          {editing ? (
            <ProfileForm
              profile={data.profile}
              onDone={() => setEditing(false)}
            />
          ) : (
            <>
              <dl className="mt-4 flex flex-col gap-2 text-sm">
                <Row label="الهاتف" value={data.profile.phoneNumber} ltr />
                <Row label="المادة" value={data.profile.specialization} />
                <Row label="رقم الموظف" value={data.profile.identifier} ltr />
                <Row
                  label="تاريخ الانضمام"
                  value={displayDate(data.profile.joinedAtText)}
                />
              </dl>

              {/* `PUT /api/TeacherDashboard/profile` has always existed and
                  accepts a teacher token - the admin and guardian portals both
                  use it. This screen showed the four fields it writes and
                  offered no way to change any of them. */}
              <Button
                variant="outline"
                size="xs"
                className="mt-4"
                onClick={() => setEditing(true)}
              >
                تعديل الملف الشخصي
              </Button>
            </>
          )}
        </section>

        <Panel title="إعدادات الحساب">
          <ul className="flex flex-col">
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="text-base">تغيير كلمة المرور</span>
              <Button
                variant="outline"
                size="xs"
                disabled={!data.accountSettings.canChangePassword}
                onClick={() => setChanging((v) => !v)}
                aria-expanded={changing}
              >
                تغيير
              </Button>
            </li>

            {changing ? (
              <li className="border-border border-t py-3">
                <form
                  className="flex flex-col gap-3"
                  onSubmit={form.handleSubmit((values) =>
                    changePassword
                      .mutateAsync(values)
                      .then(() => {
                        form.reset();
                        setChanging(false);
                      })
                      .catch(() => {
                        // Surfaced through `changePassword.error` below.
                      }),
                  )}
                >
                  <PasswordField
                    label="كلمة المرور الحالية"
                    error={form.formState.errors.currentPassword?.message}
                    {...form.register("currentPassword")}
                  />
                  <PasswordField
                    label="كلمة المرور الجديدة"
                    error={form.formState.errors.newPassword?.message}
                    {...form.register("newPassword")}
                  />
                  <PasswordField
                    label="تأكيد كلمة المرور"
                    error={form.formState.errors.confirmPassword?.message}
                    {...form.register("confirmPassword")}
                  />

                  {changePassword.isError ? (
                    <ErrorState
                      message={changePassword.error.message}
                      className="py-2"
                    />
                  ) : null}

                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={changePassword.isPending}
                    >
                      {changePassword.isPending ? "جارٍ الحفظ…" : "حفظ"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        form.reset();
                        setChanging(false);
                      }}
                    >
                      إلغاء
                    </Button>
                  </div>
                </form>
              </li>
            ) : null}

            <li className="border-border flex items-center justify-between gap-3 border-t py-3">
              <div className="text-start">
                <p className="text-base">المصادقة الثنائية</p>
                <p className="text-muted-foreground text-xs">
                  تأمين حساب المعلم بالمصادقة الثنائية
                </p>
              </div>
              <Switch
                checked={twoFactor}
                onCheckedChange={setTwoFactor}
                aria-label="المصادقة الثنائية"
              />
            </li>
            <li className="border-border flex items-center justify-between gap-3 border-t py-3">
              <span className="text-base">جلسات تسجيل الدخول</span>
              <button
                type="button"
                disabled={!data.accountSettings.activeSessionsAvailable}
                className="text-primary text-sm font-medium hover:underline disabled:opacity-50"
              >
                إدارة
              </button>
            </li>
          </ul>
        </Panel>

        <Panel title="الخصوصية">
          <ul className="flex flex-col">
            {PRIVACY.map((item, i) => (
              <li
                key={item.id}
                className={cn(
                  "flex items-center justify-between gap-3 py-3",
                  i > 0 && "border-border border-t",
                )}
              >
                <div className="text-start">
                  <p className="text-base">{item.label}</p>
                  <p className="text-muted-foreground text-xs">{item.detail}</p>
                </div>
                <Switch
                  checked={privacy[item.id]}
                  onCheckedChange={(v) =>
                    setPrivacy((prev) => ({ ...prev, [item.id]: v }))
                  }
                  aria-label={item.label}
                />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function PasswordField({
  label,
  error,
  ...props
}: React.ComponentProps<"input"> & { label: string; error?: string }) {
  return (
    <label className="flex flex-col gap-1 text-start">
      <span className="text-sm font-medium">{label}</span>
      <Input type="password" aria-invalid={Boolean(error)} {...props} />
      {error ? (
        <span role="alert" className="text-destructive text-xs">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-border bg-card rounded-md border p-5">
      <h3 className="mb-2 text-start text-base font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Row({
  label,
  value,
  ltr,
}: {
  label: string;
  value: string;
  ltr?: boolean;
}) {
  return (
    /* The term leads and the value trails, which puts the label at the
       inline-start edge - the right, in Arabic - directly under the panel
       title it belongs to. This is also the order a definition list requires:
       <dd> before its <dt> breaks the pairing assistive tech reads. */
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium" dir={ltr ? "ltr" : undefined}>
        {value}
      </dd>
    </div>
  );
}
