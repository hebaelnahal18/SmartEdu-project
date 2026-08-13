import { useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary, ErrorState } from "@/components/data/QueryBoundary";
import { EmptyState } from "@/components/data/EmptyState";
import { cn } from "@/lib/utils";
import {
  countUnit,
  dateAr,
  roleAr,
  statusKey,
  statusLabel,
} from "@/lib/api-format";
import {
  useChangeGuardianPassword,
  useGuardianSettings,
  useUpdateGuardianProfile,
} from "@/hooks/api/useGuardian";
import { useSelectedChild } from "@/portals/parent/useSelectedChild";
import type { GuardianSettings } from "@/api/types/guardian";
import type { UpdateGuardianProfileDto } from "@/api/types/models";

/**
 * Parent account settings: profile, linked students, security.
 *
 * The linked-students list is a radio group. Which child the account is
 * currently viewing is a single choice among several, so arrow keys move
 * through it and the selection is announced - rather than a set of cards where
 * only a pink border says which one is active. It writes through to the same
 * shared selection every other screen in this portal reads.
 *
 * `/settings` also reports a `preferences` block (language, appearance). It is
 * deliberately not rendered: there is no write route for it (`/profile` and
 * `/change-password` are the only writable guardian endpoints), the app ships
 * no dark theme and no translation layer, so the section could only ever have
 * been a read-out of two values the parent cannot act on.
 */
export default function ParentSettingsPage() {
  const query = useGuardianSettings();

  return (
    <div className="flex flex-col gap-5">
      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-56 rounded-md" />
            <Skeleton className="h-64 rounded-md" />
            <Skeleton className="h-40 rounded-md" />
          </div>
        }
      >
        {(data) => <SettingsBody data={data} />}
      </QueryBoundary>
    </div>
  );
}

/** Security rows. The API reports which are available, not their copy. */
const SECURITY_ITEMS: {
  id: keyof GuardianSettings["security"];
  icon: IconName;
  title: string;
  detail: string;
}[] = [
  {
    id: "canChangePassword",
    icon: "lock",
    title: "تغيير كلمة المرور",
    detail: "حدّث كلمة مرور حسابك بانتظام.",
  },
  {
    id: "activeSessionsAvailable",
    icon: "shield",
    title: "الجلسات النشطة",
    detail: "راجع الأجهزة التي سجّلت الدخول من حسابك.",
  },
  {
    id: "devicesTrackingAvailable",
    icon: "settings",
    title: "تتبّع الأجهزة",
    detail: "تنبيهات عند تسجيل الدخول من جهاز جديد.",
  },
];

function SettingsBody({ data }: { data: GuardianSettings }) {
  const { select, studentId, list: childList } = useSelectedChild();
  const [editing, setEditing] = useState(false);
  const [changing, setChanging] = useState(false);

  /* This screen reads three separate sections out of one payload, and each is
     defaulted: a response missing one of them renders the rest of the screen
     rather than taking the page down to the error boundary. */
  const profile = data.profile;
  const linkedStudents = data.linkedStudents ?? [];

  if (!profile) {
    return <EmptyState message="لا توجد بيانات لعرضها" />;
  }

  /* The frame's "تاريخ الانضمام". `/GuardianDashboard/settings` declares no
     such field and no other guardian route carries one, so this reads whatever
     the live payload happens to send under the two names the rest of the API
     uses for it and shows the row only if one is really there. Never a
     placeholder: a made-up join date is worse than no join date. */
  const joinedAt = profile.createdAt ?? profile.joinedAt ?? null;

  return (
    <>
      {/* Frame `2543:2193`: the profile block at the inline-start edge, a
          284-tall rule, and the four labelled facts beyond it. The frame reads
          right-to-left, and Figma exports it left-to-right, so within every
          pair below the glyph is written *first* - authored the way Figma
          emits it, each icon lands on the wrong side of its own label.
          For the same reason every stack here is `items-start`, not the
          `items-end` Figma emits: on an LTR export that word means "right",
          and taken literally it drove the badge, the caption and the contact
          list to the left edge, away from the name they sit under. */}
      <section className="bg-card flex flex-wrap items-center justify-center gap-x-[155px] gap-y-10 rounded-lg px-6 py-10 shadow-[0_4px_10px_rgba(0,0,0,0.05)]">
        <div className="flex w-[457px] max-w-full flex-col items-start gap-8">
          <div className="flex w-full items-center justify-between gap-4">
            <h2 className="text-[30px] leading-normal font-semibold text-black">
              الملف الشخصي
            </h2>

            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-expanded={editing}
              className="bg-brand-pink-100 text-brand-pink-600 focus-visible:ring-ring flex h-8 min-w-[74px] items-center justify-center rounded-sm px-[9px] text-[16px] font-medium outline-none focus-visible:ring-2"
            >
              {editing ? "إلغاء" : "تعديل"}
            </button>
          </div>

          <div className="flex w-full flex-wrap items-start gap-[19px]">
            <div className="relative shrink-0">
              <Avatar className="size-[134px]">
                <AvatarFallback className="text-3xl">
                  {(profile.fullName ?? "").slice(0, 2)}
                </AvatarFallback>
              </Avatar>
              {/* No endpoint carries a guardian avatar: `UpdateGuardianProfileDto`
                  is name, email, phone, relationship and address, and there is
                  no upload route under `/GuardianDashboard`. The frame draws
                  the camera, so it keeps its place and is explicitly disabled
                  rather than looking live and doing nothing. */}
              <button
                type="button"
                disabled
                title="تغيير الصورة غير متاح حاليًا"
                className="bg-brand-pink-100 text-brand-pink-600 focus-visible:ring-ring absolute start-[5px] top-[104px] flex size-9 items-center justify-center rounded-[24px] outline-none focus-visible:ring-2 disabled:opacity-60"
                aria-label="تغيير صورة الحساب"
              >
                <Icon name="camera" size={16} />
              </button>
            </div>

            <div className="flex w-[304px] max-w-full min-w-0 flex-col items-start gap-4">
              <div className="flex w-full flex-col items-start gap-6">
                <div className="flex w-full flex-col items-start gap-[9px]">
                  <p className="w-full text-start text-[24px] leading-normal font-medium text-black">
                    {profile.fullName}
                  </p>
                  {/* `profile.role` is the raw API enum ("Guardian"), the one
                      English word on an otherwise Arabic screen. */}
                  <span className="bg-brand-pink-100 text-brand-pink-600 flex items-center justify-center rounded-[22px] px-[9px] py-1 text-[12px] font-medium whitespace-nowrap">
                    {roleAr(profile.role)}
                  </span>
                </div>

                <p className="text-muted-foreground w-full text-start text-[16px] leading-normal">
                  إدارة معلوماتك الشخصية وتفضيلات الحساب
                </p>
              </div>

              <ul className="flex w-full min-w-0 flex-col items-start gap-3">
                <ProfileLine icon="mail" value={profile.email} gap="gap-1" />
                <ProfileLine
                  icon="phone"
                  value={profile.phoneNumber}
                  gap="gap-2.5"
                />
                <ProfileLine
                  icon="location"
                  value={profile.address}
                  gap="gap-1.5"
                />
              </ul>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-14">
          {/* The frame's 284-tall rule. Decorative, so it is not an `<hr>`. */}
          <span
            aria-hidden
            className="bg-border hidden h-[284px] w-px shrink-0 lg:block"
          />

          <dl className="flex w-[164px] flex-col items-start gap-4">
            <MetaRow
              icon="students"
              label="صلة القرابة"
              value={profile.relationshipToStudent}
              width={69}
            />
            {/* Rendered only when the payload carries it - see `joinedAt`. */}
            {joinedAt ? (
              <MetaRow
                icon="schedule"
                label="تاريخ الانضمام"
                value={dateAr(joinedAt)}
                width={90}
              />
            ) : null}
            {/* Was `${count} طلاب`, which renders "1 طلاب" - a plural after a
                one. Arabic agrees the noun with the number. */}
            <MetaRow
              icon="parents"
              label="الحساب مرتبط بـ"
              value={countUnit(linkedStudents.length, "student")}
              width={108}
            />
            <MetaRow
              icon="shield"
              label="نوع الحساب"
              value={roleAr(profile.role)}
              width={81}
            />
          </dl>
        </div>

        {editing ? (
          <div className="w-full">
            <ProfileForm profile={profile} onDone={() => setEditing(false)} />
          </div>
        ) : null}
      </section>

      <section className="border-border bg-card rounded-md border p-6">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
          <Icon name="parents" size={20} className="text-brand-pink" />
          الطلاب المرتبطون
        </h2>

        <ul
          role="radiogroup"
          aria-label="الطلاب المرتبطون"
          className="flex flex-col gap-3"
        >
          {linkedStudents.map((student) => (
            <li key={student.id}>
              <LinkedStudentRow
                student={student}
                /* `/settings.linkedStudents` carries no portrait, but
                   `/children` - already in the cache, since every screen in
                   this portal reads it - carries one per child. Matched on the
                   backend id, never on the name. */
                imageUrl={
                  childList.find((c) => c.studentId === student.id)?.imageUrl
                }
                isActive={student.id === studentId}
                onSelect={() => select(student.id)}
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="border-border bg-card rounded-md border p-6">
        <h2 className="mb-4 text-lg font-semibold">الأمان</h2>

        <ul className="flex flex-col gap-4">
          {SECURITY_ITEMS.filter((item) => data.security?.[item.id]).map(
            (item) => {
              /* Only the password row has a route behind it
                 (`PUT /change-password`). Sessions and device tracking are
                 reported as available but have no endpoint, so those rows stay
                 informational rather than being buttons that answer nothing. */
              const opens = item.id === "canChangePassword";

              const body = (
                <>
                  <span className="bg-brand-pink-50 text-brand-pink flex size-11 shrink-0 items-center justify-center rounded-full">
                    <Icon name={item.icon} size={20} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-medium">
                      {item.title}
                    </span>
                    <span className="text-muted-foreground block text-sm">
                      {item.detail}
                    </span>
                  </span>
                  {opens ? (
                    /* Trailing disclosure on a row that opens: it aims at the
                       inline-end, the way the row travels. */
                    <Icon
                      name="chevronEnd"
                      size={18}
                      className="text-muted-foreground"
                    />
                  ) : null}
                </>
              );

              return (
                <li key={item.id}>
                  {opens ? (
                    <button
                      type="button"
                      onClick={() => setChanging((v) => !v)}
                      aria-expanded={changing}
                      className="hover:bg-muted focus-visible:ring-ring flex w-full items-center gap-3 rounded-sm p-2 text-start transition-colors outline-none focus-visible:ring-2"
                    >
                      {body}
                    </button>
                  ) : (
                    <div className="flex w-full items-center gap-3 rounded-sm p-2 text-start">
                      {body}
                    </div>
                  )}

                  {opens && changing ? (
                    <PasswordForm onDone={() => setChanging(false)} />
                  ) : null}
                </li>
              );
            },
          )}
        </ul>
      </section>
    </>
  );
}

/**
 * The five writable fields of `UpdateGuardianProfileDto`, and only those - the
 * identifier and the role are read-only on this endpoint.
 */
const PROFILE_FIELDS: {
  key: keyof UpdateGuardianProfileDto;
  label: string;
  type?: string;
  dir?: "ltr";
}[] = [
  { key: "fullName", label: "الاسم" },
  { key: "email", label: "البريد الإلكتروني", type: "email", dir: "ltr" },
  { key: "phoneNumber", label: "الهاتف", dir: "ltr" },
  { key: "relationshipToStudent", label: "صلة القرابة" },
  { key: "address", label: "العنوان" },
];

/**
 * Every field is checked before the request goes out.
 *
 * `PUT /GuardianDashboard/profile` replaces the record rather than patching it,
 * so a field left blank is a field wiped. Nothing here was validated or even
 * marked required, which meant clearing a box and saving would quietly erase
 * the guardian's name, phone or address.
 *
 * `current` is the address the API itself supplied. The seeded guardian's is
 * `Mohammed Ahmad@smartedu.com` - a space in the local part - so the strict
 * pattern rejected the untouched value the form had just been filled with, and
 * the parent could not save a phone number or an address without first editing
 * an email they had no reason to touch. Native validation had already been
 * turned off over this exact address (`noValidate` below); the hand-rolled
 * check then reintroduced the same block. A value the server is already storing
 * is accepted as-is; anything the parent actually types is held to the pattern.
 */
function validateProfile(
  v: UpdateGuardianProfileDto,
  current: GuardianSettings["profile"],
): Record<string, string> {
  const out: Record<string, string> = {};
  const text = (s: string | null | undefined) => (s ?? "").trim();

  const email = text(v.email);
  const unchangedEmail = email === text(current.email) && email.length > 0;

  if (text(v.fullName).length < 2) out.fullName = "أدخل الاسم الكامل";
  if (!unchangedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    out.email = "أدخل بريدًا إلكترونيًا صحيحًا";
  if (!/^[0-9+\-\s()]{6,}$/.test(text(v.phoneNumber)))
    out.phoneNumber = "أدخل رقم هاتف صحيح";
  if (text(v.relationshipToStudent).length < 2)
    out.relationshipToStudent = "أدخل صلة القرابة";
  if (text(v.address).length < 2) out.address = "أدخل العنوان";

  return out;
}

function ProfileForm({
  profile,
  onDone,
}: {
  profile: GuardianSettings["profile"];
  onDone: () => void;
}) {
  const save = useUpdateGuardianProfile();
  const submitting = useRef(false);
  const [values, setValues] = useState<UpdateGuardianProfileDto>({
    fullName: profile.fullName,
    email: profile.email,
    phoneNumber: profile.phoneNumber,
    relationshipToStudent: profile.relationshipToStudent,
    address: profile.address,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <form
      className="border-border mt-5 flex flex-col gap-4 border-t pt-5"
      /* `noValidate`: the API stores addresses the browser's own `type="email"`
         rule rejects, and native validation refuses to submit without saying
         why. Validation is done here instead, so the reason is visible and
         written in Arabic. */
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const found = validateProfile(values, profile);
        setErrors(found);
        if (Object.keys(found).length > 0) return;
        // `disabled` cannot stop a second submit raised in the same tick.
        if (submitting.current) return;
        submitting.current = true;
        save.mutate(values, {
          onSuccess: onDone,
          onSettled: () => {
            submitting.current = false;
          },
        });
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {PROFILE_FIELDS.map((field) => (
          <label key={field.key} className="flex flex-col gap-1.5 text-start">
            <span className="text-sm font-medium">{field.label}</span>
            <Input
              type={field.type ?? "text"}
              dir={field.dir}
              aria-invalid={errors[field.key] ? true : undefined}
              value={values[field.key] ?? ""}
              onChange={(event) =>
                setValues((prev) => ({
                  ...prev,
                  [field.key]: event.target.value,
                }))
              }
            />
            {errors[field.key] ? (
              <span className="text-destructive text-xs" role="alert">
                {errors[field.key]}
              </span>
            ) : null}
          </label>
        ))}
      </div>

      {save.isError ? (
        <ErrorState message={save.error.message} className="py-2" />
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          {save.isPending ? "جارٍ الحفظ…" : "حفظ"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          إلغاء
        </Button>
      </div>
    </form>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const change = useChangeGuardianPassword();
  const [values, setValues] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const submitting = useRef(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mismatch =
    values.confirmPassword.length > 0 &&
    values.newPassword !== values.confirmPassword;

  return (
    <form
      className="border-border mt-3 ms-14 flex flex-col gap-3 border-s ps-4"
      /* The submit stays enabled and reports what is missing, like the profile
         form above it: a button disabled until every rule passes tells the
         parent nothing about why. */
      onSubmit={(event) => {
        event.preventDefault();
        const found: Record<string, string> = {};
        if (values.currentPassword.length === 0)
          found.currentPassword = "أدخل كلمة المرور الحالية";
        if (values.newPassword.length < 8)
          found.newPassword = "كلمة المرور الجديدة 8 أحرف على الأقل";
        if (values.confirmPassword !== values.newPassword)
          found.confirmPassword = "كلمتا المرور غير متطابقتين";
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        if (submitting.current) return;
        submitting.current = true;
        change.mutate(values, {
          onSuccess: onDone,
          /* The server's own refusal, translated and keyed to the field it
             belongs to, so "كلمة المرور الحالية غير صحيحة" lands under the
             box that caused it instead of only in the banner below. */
          onError: (error) => {
            if (error.fields) setErrors(error.fields);
          },
          onSettled: () => {
            submitting.current = false;
          },
        });
      }}
    >
      {(
        [
          { key: "currentPassword", label: "كلمة المرور الحالية" },
          { key: "newPassword", label: "كلمة المرور الجديدة" },
          { key: "confirmPassword", label: "تأكيد كلمة المرور" },
        ] as const
      ).map((field) => (
        <label key={field.key} className="flex flex-col gap-1.5 text-start">
          <span className="text-sm font-medium">{field.label}</span>
          <Input
            type="password"
            autoComplete={
              field.key === "currentPassword"
                ? "current-password"
                : "new-password"
            }
            aria-invalid={errors[field.key] ? true : undefined}
            value={values[field.key]}
            onChange={(event) =>
              setValues((prev) => ({ ...prev, [field.key]: event.target.value }))
            }
          />
          {errors[field.key] ? (
            <span className="text-destructive text-xs" role="alert">
              {errors[field.key]}
            </span>
          ) : null}
        </label>
      ))}

      {mismatch ? (
        <p role="alert" className="text-destructive text-sm">
          كلمتا المرور غير متطابقتين
        </p>
      ) : null}
      {/* Only when the failure could not be pinned to a field - otherwise the
          same sentence appears twice, once under the box and once here. */}
      {change.isError && !change.error.fields ? (
        <ErrorState message={change.error.message} className="py-2" />
      ) : null}

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          size="sm"
          disabled={change.isPending}
        >
          {change.isPending ? "جارٍ الحفظ…" : "حفظ"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          إلغاء
        </Button>
      </div>
    </form>
  );
}

/**
 * How a child's risk status reads on the row (frame `2544:2352`).
 *
 * The API sends `riskStatus` and its own `statusText`; it does not send the
 * second line the frame draws under it, so that caption is UI copy chosen by
 * the real status rather than a field. A status this table does not know gets
 * no caption at all - inventing one would put a claim about a child's progress
 * on screen that nothing in the payload supports.
 *
 * Keys are `statusLabel`'s own normalisation (spacing and case stripped), so
 * the API's English enum and the Arabic it sometimes sends instead both land.
 */
const RISK_READOUT: Record<
  string,
  { tone: "success" | "warning" | "destructive"; caption: string; icon: IconName }
> = {
  stable: { tone: "success", caption: "الأداء جيد", icon: "trendUp" },
  مستقر: { tone: "success", caption: "الأداء جيد", icon: "trendUp" },
  needsmonitoring: {
    tone: "warning",
    caption: "الأداء متذبذب",
    icon: "activity",
  },
  يحتاجمتابعة: { tone: "warning", caption: "الأداء متذبذب", icon: "activity" },
  atrisk: { tone: "destructive", caption: "الأداء ضعيف", icon: "activity" },
  معرضللخطر: { tone: "destructive", caption: "الأداء ضعيف", icon: "activity" },
};

/** The frame's tints and inks, by tone. */
const RISK_TONE = {
  success: { text: "text-success", tint: "bg-success/10", dot: "bg-success" },
  warning: { text: "text-warning", tint: "bg-warning/10", dot: "bg-warning" },
  destructive: {
    text: "text-destructive",
    tint: "bg-destructive/10",
    dot: "bg-destructive",
  },
} as const;

/**
 * One linked student (frame `2544:2352`).
 *
 * The row is the control: it is the radio that decides which child every other
 * screen in this portal is scoped to, so the whole card is pressable and the
 * frame's chevron is decoration on it rather than a second, separate
 * destination - the guardian portal has no per-student screen to send it to.
 *
 * As on the rest of these frames, Figma exports the row left-to-right while it
 * reads right-to-left, so each pair below is written glyph-first.
 */
function LinkedStudentRow({
  student,
  imageUrl,
  isActive,
  onSelect,
}: {
  student: GuardianSettings["linkedStudents"][number];
  imageUrl?: string;
  isActive: boolean;
  onSelect: () => void;
}) {
  const key = statusKey(student.riskStatus);
  const readout = RISK_READOUT[key];
  const tone = RISK_TONE[readout?.tone ?? "success"];

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isActive}
      onClick={onSelect}
      className={cn(
        "se-liftable flex w-full flex-wrap items-center justify-between gap-4 rounded-md border px-3 py-1 text-start",
        "focus-visible:ring-ring outline-none focus-visible:ring-2",
        isActive
          ? "border-brand-pink-600"
          : "border-border hover:bg-muted",
      )}
    >
      {/* `w-full` below `sm` so the status group drops to its own line rather
          than competing for a 190px row: the frame's chevron, portrait and two
          30-unit gaps take 161 of it between them, which left the four lines of
          name, class, id and school sharing **3px** and every one of them
          truncated to a single letter. */}
      <span className="flex min-w-0 items-center gap-6 max-sm:w-full max-sm:gap-3">
        {/* Decoration, not a destination: the row it sits on is the control -
            so it is the first thing to go when the width runs out. */}
        <Icon
          name="chevronStart"
          size={30}
          className="text-brand-pink-600 shrink-0 max-sm:hidden"
        />

        <span className="flex min-w-0 flex-1 items-center gap-[30px] max-sm:gap-3">
          <Avatar className="h-[72px] w-[77px] shrink-0 max-sm:size-12">
            {imageUrl ? (
              <AvatarImage src={imageUrl} alt="" className="aspect-auto" />
            ) : null}
            <AvatarFallback>
              {(student.fullName ?? "").slice(0, 2)}
            </AvatarFallback>
          </Avatar>

          <span className="flex w-[246px] max-w-full min-w-0 flex-col text-start leading-normal max-sm:w-auto max-sm:flex-1">
            <span className="break-words text-[20px] font-semibold text-black max-sm:text-[16px] sm:truncate">
              {student.fullName}
            </span>
            {/* `className` on this account is "الصف الأول - أ" and `gradeLevel`
                is "الصف الأول", so joining them printed "الصف الأول - الصف
                الأول - أ". The class name already contains the grade, so the
                grade is only added when it does not. */}
            <span className="text-body break-words text-[14px] sm:truncate">
              {student.className?.includes(student.gradeLevel ?? "")
                ? student.className
                : [student.gradeLevel, student.className]
                    .filter(Boolean)
                    .join(" - ")}
            </span>
            <span className="text-body break-words text-[14px] tabular-nums sm:truncate">
              {`رقم الهوية : ${student.studentNumber}`}
            </span>
            <span className="text-brand-pink-700 break-words text-[14px] sm:truncate">
              {student.schoolName}
            </span>
          </span>
        </span>
      </span>

      <span className="flex items-center gap-8 max-sm:w-full max-sm:justify-between max-sm:gap-3">
        <span
          className={cn(
            "flex w-[93px] shrink-0 flex-col items-end gap-[9px] rounded-md p-2.5",
            tone.tint,
          )}
        >
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className={cn("size-2 shrink-0 rounded-full", tone.dot)}
            />
            <span className={cn("text-[12px] font-bold", tone.text)}>
              {statusLabel(student.riskStatus, student.statusText)}
            </span>
          </span>

          {readout ? (
            <span className="flex w-full items-center gap-[11px]">
              <span className="text-muted-foreground text-[12px] font-medium whitespace-nowrap">
                {readout.caption}
              </span>
              <Icon
                name={readout.icon}
                size={16}
                className={cn("shrink-0", tone.text)}
              />
            </span>
          ) : null}
        </span>

        {/* The frame draws the selected state as a filled disc with a knocked
            out tick, which is Iconsax's own Bold `TickCircle`. */}
        <span aria-hidden className="shrink-0">
          {isActive ? (
            <Icon
              name="success"
              variant="Bold"
              size={25}
              className="text-brand-pink-600"
            />
          ) : (
            <span className="border-border block size-[25px] rounded-full border-2" />
          )}
        </span>
      </span>
    </button>
  );
}

/**
 * One contact detail: the frame's 24px glyph, then the value.
 *
 * `gap` is a prop because the frame spaces its three rows 4, 10 and 6 apart -
 * auto-layout residue from three different text widths, reproduced rather than
 * averaged.
 */
function ProfileLine({
  icon,
  value,
  gap,
}: {
  icon: IconName;
  value: string;
  gap: string;
}) {
  return (
    /* `w-full` and `min-w-0`, or the row shrink-wraps its own content and the
       value below can never be asked to give way: this account's address is
       `Mohammed.Ahmad@smartedu.com`, half again as long as the frame's sample,
       and on a phone that one row was pushing the whole page 84px wide. */
    <li
      className={cn(
        "text-body flex w-full min-w-0 items-center text-[16px]",
        gap,
      )}
    >
      <Icon name={icon} size={24} className="shrink-0" />
      {/* `dir="auto"`: an email and a phone number are Latin runs on an RTL
          line, and without it the leading "+" of a number jumps to the end.
          Wrapping rather than truncating - an address the parent cannot read
          in full is not worth the tidier line. */}
      <span dir="auto" className="min-w-0 break-words">
        {value}
      </span>
    </li>
  );
}

/**
 * One labelled fact: the frame's 48px tinted chip, then its label and value.
 *
 * The frame sets the labels in `#949494`, which measures 2.9:1 on white and
 * fails AA at this size. They take `--muted-foreground` instead, the same
 * adjustment `index.css` documents for the rest of the file's secondary grey.
 */
function MetaRow({
  icon,
  label,
  value,
  width,
}: {
  icon: IconName;
  label: string;
  value: string;
  /** The frame's own width for the text column. */
  width: number;
}) {
  return (
    <div className="flex w-full items-center justify-start gap-2">
      <span className="bg-brand-pink-100 text-brand-pink-600 flex size-12 shrink-0 items-center justify-center rounded-[24px]">
        <Icon name={icon} size={24} />
      </span>
      <div
        className="flex flex-col justify-center gap-px text-start text-[16px] leading-normal"
        style={{ width }}
      >
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="font-medium text-black">{value}</dd>
      </div>
    </div>
  );
}

