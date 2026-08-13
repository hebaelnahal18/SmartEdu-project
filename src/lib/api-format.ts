/**
 * Display guards for values the API can send in an unusable state.
 */
import { formatNumber, INTL_LOCALE } from "@/lib/format";

/**
 * .NET serialises an unset `DateTime` as `0001-01-01`, and the API's own
 * `*Text` fields pass that straight through. Rendering it puts a literal
 * "0001-01-01" on screen, so it is treated as absent.
 */
export function displayDate(text: string | null | undefined): string {
  if (!text) return "—";
  return text.startsWith("0001-01-01") ? "—" : text;
}

/**
 * A due date and time, in Arabic.
 *
 * Same problem as `remainingTimeAr`: the API ships a pre-formatted
 * `dueDateText` (`"2026-08-09 12:00 PM"`) built in English, so an Arabic screen
 * ends up reading "PM" with Latin digits. The structured `dueDate` it was
 * derived from is in the same payload, so the display is rebuilt from that.
 */
const DUE_FMT_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
};

export function dateTimeAr(value: string | null | undefined): string {
  if (!value || value.startsWith("0001-01-01")) return "—";
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return "—";
  return new Intl.DateTimeFormat(INTL_LOCALE, DUE_FMT_OPTIONS).format(at);
}

/**
 * A calendar date on its own, in Arabic.
 *
 * `dateTimeAr` always appends a clock, which is right for a deadline and wrong
 * for a date of birth. Same guards: an unset `DateTime` and an unparseable
 * value both read as absent rather than as `1 يناير 1`.
 */
const DATE_FMT_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "long",
  year: "numeric",
};

export function dateAr(value: string | null | undefined): string {
  if (!value || value.startsWith("0001-01-01")) return "—";
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return "—";
  return new Intl.DateTimeFormat(INTL_LOCALE, DATE_FMT_OPTIONS).format(at);
}

/**
 * A stored instant as an `<input type="date">` value (`YYYY-MM-DD`).
 *
 * Local parts rather than `toISOString().slice(0, 10)`. Several of these
 * timestamps are the end of a local day, which west of UTC already falls on the
 * next UTC date - slicing the ISO string would seed an edit form with a date
 * one day later than the one that was saved.
 *
 * Empty for an absent value and for .NET's unset `DateTime`: a date input
 * cannot render `0001-01-01` as anything a person would recognise.
 */
export function isoDateInput(value: string | null | undefined): string {
  if (!value || value.startsWith("0001-01-01")) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * How long is left before a due date, in Arabic.
 *
 * The assignments endpoint sends a pre-formatted `remainingTime` - but it
 * builds it in English (`"5 day(s)"`, `"3 hour(s)"`), which is unreadable in
 * an Arabic RTL interface and carries the English plural bracket besides. The
 * same payload also carries the structured `dueDate` that string was derived
 * from, so the figure is recomputed from it here rather than shown raw.
 *
 * Arabic pluralises on the number, not with a suffix: one day is يوم, two are
 * يومان, 3-10 take the plural أيام, and 11+ return to the singular. Anything
 * past the due date reads as overdue rather than as a negative count.
 */
export function remainingTimeAr(
  dueDate: string | null | undefined,
  now: number = Date.now(),
): string {
  if (!dueDate) return "—";
  const due = new Date(dueDate).getTime();
  if (!Number.isFinite(due)) return "—";

  const ms = due - now;
  if (ms <= 0) return "انتهى الموعد";

  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days >= 1) return countUnit(days, "day");
  if (hours >= 1) return countUnit(hours, "hour");
  return countUnit(Math.max(1, minutes), "minute");
}

/**
 * A counted noun, agreeing with its number.
 *
 * Arabic distinguishes six plural categories: 1 and 2 have their own forms,
 * 3-10 take the plural, and 11+ returns to the singular in the accusative.
 * Rather than hand-roll those rules, the category comes from
 * `Intl.PluralRules` and the wording from the table below - which is what
 * fixes 11-99 taking the accusative singular.
 */
const UNITS = {
  day: {
    zero: "{count} أيام",
    one: "يوم",
    two: "يومان",
    few: "{count} أيام",
    many: "{count} يومًا",
    other: "{count} يوم",
  },
  hour: {
    zero: "{count} ساعات",
    one: "ساعة",
    two: "ساعتان",
    few: "{count} ساعات",
    many: "{count} ساعة",
    other: "{count} ساعة",
  },
  minute: {
    zero: "{count} دقائق",
    one: "دقيقة",
    two: "دقيقتان",
    few: "{count} دقائق",
    many: "{count} دقيقة",
    other: "{count} دقيقة",
  },
  session: {
    zero: "{count} حصص",
    one: "حصة",
    two: "حصتان",
    few: "{count} حصص",
    many: "{count} حصة",
    other: "{count} حصة",
  },
  student: {
    zero: "{count} طلاب",
    one: "طالب واحد",
    two: "طالبان",
    few: "{count} طلاب",
    many: "{count} طالبًا",
    other: "{count} طالب",
  },
} satisfies Record<string, Record<Intl.LDMLPluralRule, string>>;

export type UnitKey = keyof typeof UNITS;

const PLURAL_RULES = new Intl.PluralRules(INTL_LOCALE);

export function countUnit(n: number, unit: UnitKey): string {
  const count = Number.isFinite(n) ? n : 0;
  const category = PLURAL_RULES.select(count);
  return UNITS[unit][category].replace(
    "{count}",
    formatNumber(count, "arabic"),
  );
}

/**
 * Arabic day abbreviations for chart axes.
 *
 * The API is not consistent about the form it sends: the student dashboard
 * returns two-letter codes ("Mo") while the admin dashboard returns full names
 * ("Monday"), so both are accepted and anything unrecognised falls through
 * unchanged rather than rendering blank.
 */
/**
 * A time of day, in Arabic.
 *
 * The guardian assignment payloads carry `timeText: "12:00 PM"` - built in
 * English, with a Latin meridiem - next to the structured `dueDate` it came
 * from. The exam payloads on the same account already send `"09:00 ص"`, so the
 * screens were showing both conventions side by side. This rebuilds the string
 * from the timestamp so every one of them reads the same way.
 */
const TIME_FMT_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
};

export function timeAr(value: string | null | undefined): string {
  if (!value || value.startsWith("0001-01-01")) return "—";
  const at = new Date(value).getTime();
  if (!Number.isFinite(at)) return "—";
  return new Intl.DateTimeFormat(INTL_LOCALE, TIME_FMT_OPTIONS).format(at);
}

/**
 * Arabic label for an exam type.
 *
 * `/GuardianDashboard/exams` translates `Final`, `Midterm`, `Monthly` and
 * `Quiz` but passes `Activity` through untranslated, so one row in the table
 * read "Activity" while the rest were Arabic. `/grades` calls the same type
 * `نشاط`, which is the wording used here. Anything already translated is left
 * exactly as the API sent it.
 */
const EXAM_TYPE: Record<string, string> = {
  Activity: "نشاط",
  Final: "نهائي",
  Midterm: "نصفي",
  Monthly: "شهري",
  Quiz: "كويز",
};

function examTypeLabel(value: string): string | null {
  return EXAM_TYPE[value] ?? null;
}

export function examTypeAr(
  text: string | null | undefined,
  type?: string | null,
): string {
  const shown = (text ?? "").trim();
  if (shown && !examTypeLabel(shown)) return shown;
  return examTypeLabel(shown) ?? examTypeLabel((type ?? "").trim()) ?? shown ?? "—";
}

/**
 * Arabic label for the overall evaluation on the grades screen.
 *
 * `/GuardianDashboard/grades` sends `evaluationText` in English ("Excellent")
 * even though every other string in the same payload is Arabic.
 */
/** API spelling -> Arabic. The API sends two spellings for two of them. */
const EVALUATION: Record<string, string> = {
  Excellent: "ممتاز",
  "Very Good": "جيد جدًا",
  VeryGood: "جيد جدًا",
  Good: "جيد",
  Acceptable: "مقبول",
  Pass: "مقبول",
  Weak: "ضعيف",
  Fail: "راسب",
};

export function evaluationAr(text: string | null | undefined): string {
  const shown = (text ?? "").trim();
  if (!shown) return "—";
  return EVALUATION[shown] ?? shown;
}

/**
 * Was the student in the room?
 *
 * `/GuardianDashboard/attendance` documents `status` as "Present" | "Absent" |
 * "Late" but answers in Arabic ("حاضر"). Both spellings are accepted, so the
 * screen reads the record correctly either way.
 */
const PRESENT = new Set(["present", "حاضر", "حاضرة"]);
const LATE = new Set(["late", "متأخر", "متأخرة", "متاخر"]);

export function isPresent(status: string | null | undefined): boolean {
  const key = (status ?? "").trim().toLowerCase();
  return PRESENT.has(key) || LATE.has(key);
}

/** Late counts as attended, but is worth colouring apart from a clean present. */
export function isLate(status: string | null | undefined): boolean {
  return LATE.has((status ?? "").trim().toLowerCase());
}

/**
 * Was the session held in school rather than over SmartEdu?
 *
 * Same mismatch as above: `sessionType` is documented as "Onsite" but arrives
 * as "وجاهي", so every session was pilled as remote.
 */
const ONSITE = new Set(["onsite", "on-site", "وجاهي", "حضوري"]);

export function isOnsiteSession(sessionType: string | null | undefined): boolean {
  return ONSITE.has((sessionType ?? "").trim().toLowerCase());
}

/**
 * Arabic label for a session or exam delivery mode.
 *
 * `/exams` reports the mode in its `status` field and labels the remote one
 * "Smart Edu" - a Latin string, spaced differently from the brand used
 * everywhere else on these screens.
 */
const MODE: Record<string, string> = {
  onsite: "وجاهي",
  "on-site": "وجاهي",
  // The API answers this field in Arabic as often as in English, so both
  // spellings are mapped - the Arabic ones so the wording is normalised to the
  // single spelling these screens use.
  "وجاهي": "وجاهي",
  "حضوري": "وجاهي",
  "smart edu": "SmartEdu",
  smartedu: "SmartEdu",
  "سمارت ايدو": "SmartEdu",
};

export function sessionModeAr(mode: string | null | undefined): string {
  const shown = (mode ?? "").trim();
  if (!shown) return "—";
  return MODE[shown.toLowerCase()] ?? shown;
}

/**
 * Arabic label for the API's role enum.
 *
 * `/GuardianDashboard/settings` reports `role: "Guardian"` verbatim, which is
 * the only English word on that screen.
 */
/** API role -> its Arabic name. Same wording as `ROLE_LABEL` in the auth store. */
const ROLE: Record<string, string> = {
  Guardian: "ولي أمر",
  Teacher: "معلم",
  Student: "طالب",
  Admin: "مدير النظام",
};

export function roleAr(role: string | null | undefined): string {
  const shown = (role ?? "").trim();
  if (!shown) return "—";
  return ROLE[shown] ?? shown;
}

/** Every spelling the two dashboards use, mapped to one Arabic abbreviation. */
const DAY: Record<string, string> = {
  sa: "سب", sat: "سب", saturday: "سب",
  su: "أح", sun: "أح", sunday: "أح",
  mo: "اث", mon: "اث", monday: "اث",
  tu: "ثل", tue: "ثل", tuesday: "ثل",
  we: "أر", wed: "أر", wednesday: "أر",
  th: "خم", thu: "خم", thursday: "خم",
  fr: "جم", fri: "جم", friday: "جم",
};

export function displayDay(day: string): string {
  return DAY[day.trim().toLowerCase()] ?? day;
}

/**
 * The address a verification code was sent to, masked for display.
 *
 * The reset endpoints answer with a generic message rather than echoing the
 * address, so the only address there is to show is the one that was typed. It
 * is masked on the way out so a shoulder-reader cannot lift a full address off
 * the confirmation step.
 */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return email;

  const name = email.slice(0, at);
  const domain = email.slice(at + 1);
  const head = name.slice(0, Math.min(3, name.length));

  return `${head}${"*".repeat(Math.max(name.length - head.length, 3))}@${domain}`;
}

/**
 * A status enum, in Arabic.
 *
 * The API answers status twice: a machine value (`status`, `riskStatus`) and a
 * pre-rendered Arabic label (`statusText`, `riskStatusText`), and it is not
 * consistent about which of the two it fills in.
 *
 * So the machine value is resolved where it is recognised, and the API's own
 * text is the fallback. A value this map has never seen therefore renders
 * exactly as it does today rather than disappearing, which is what makes this
 * safe against an enum the backend adds later. Both spellings the API is known
 * to use - English and Arabic - resolve to the same label, because it is not
 * consistent about which one it sends.
 */
const STATUS: Record<string, string> = {
  // Account / activity
  active: "نشط",
  نشط: "نشط",
  inactive: "غير نشط",
  غيرنشط: "غير نشط",
  onleave: "في إجازة",
  فيإجازة: "في إجازة",
  // Risk
  atacademicrisk: "معرض للخطر",
  atrisk: "معرض للخطر",
  معرضللخطر: "معرض للخطر",
  needsmonitoring: "يحتاج متابعة",
  يحتاجمتابعة: "يحتاج متابعة",
  stable: "مستقر",
  مستقر: "مستقر",
  // Work state
  completed: "مكتمل",
  مكتمل: "مكتمل",
  مكتملة: "مكتمل",
  inprogress: "قيد التنفيذ",
  قيدالتنفيذ: "قيد التنفيذ",
  notstarted: "لم يبدأ",
  لميبدأ: "لم يبدأ",
  late: "متأخر",
  متأخر: "متأخر",
  متأخرة: "متأخر",
  pending: "قيد الانتظار",
  submitted: "مسلم",
  مسلم: "مسلم",
  graded: "مصحح",
  // Publication
  published: "منشور",
  منشور: "منشور",
  draft: "مسودة",
  مسودة: "مسودة",
};

/**
 * One spelling per API enum value.
 *
 * The API sends the same state as `AtAcademicRisk`, `at_academic_risk` and
 * `At Academic Risk` depending on the endpoint, so every comparison against an
 * enum goes through this first: spacing, separators and case are stripped and
 * all three land on one key.
 */
export function statusKey(value: string | null | undefined): string {
  return (value ?? "").replace(/[\s_-]/g, "").toLowerCase();
}

export function statusLabel(
  value: string | null | undefined,
  fallbackText?: string | null,
): string {
  const shown = (fallbackText ?? "").trim() || (value ?? "").trim();
  const label = STATUS[statusKey(value)];
  if (label) return label;

  // No machine value matched; try the display text itself, which the API
  // sometimes sends where the enum would be.
  const byText = STATUS[statusKey(fallbackText)];
  return byText ?? (shown || "—");
}

/**
 * When an account last signed in.
 *
 * The API ships both a timestamp (`lastLoginAt`) and a pre-rendered Arabic
 * label (`lastLoginAtText`, "لم يسجل الدخول" for an account that never has).
 * The label was rendered directly, so its date part carried Arabic-Indic
 * digits on screens that use Latin ones.
 *
 * `0001-01-01` is .NET's unset `DateTime`, which is what "never signed in"
 * actually is in this payload.
 */
export function lastLoginLabel(
  timestamp: string | null | undefined,
  fallbackText?: string | null,
): string {
  if (!timestamp || timestamp.startsWith("0001-01-01")) {
    return "لم يسجل الدخول";
  }
  const shown = dateTimeAr(timestamp);
  return shown === "—" ? displayDate(fallbackText) : shown;
}
