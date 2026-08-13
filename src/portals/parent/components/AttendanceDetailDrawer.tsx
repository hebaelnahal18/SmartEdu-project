import { Icon, type IconName } from "@/components/icons";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { TonePill } from "@/components/data/TonePill";
import { cn } from "@/lib/utils";
import { displayDate, isLate, isPresent, sessionModeAr, statusLabel } from "@/lib/api-format";
import { countUnit } from "@/lib/api-format";
import type { GuardianAttendance } from "@/api/types/guardian";

type AttendanceRecord = GuardianAttendance["records"][number];

/**
 * One attendance record in full (frame `2330:1243`, "التفاصيل").
 *
 * A full-height drawer against the inline-end edge, opened from the log's
 * "التفاصيل" column - the same placement and chrome the assignment drawer next
 * to it uses, so the two detail panels in this portal behave alike.
 *
 * **What the frame draws that the API cannot fill.** `/attendance/{studentId}`
 * reports ten fields per record - date, time, subject, teacher, session type,
 * status and a note - and nothing else. Three parts of the frame have no data
 * behind them anywhere in the spec, so they are not drawn rather than being
 * filled with invented values:
 *
 * - **"تم تسجيل الحضور بواسطة"** - no recorder is reported. The frame's own
 *   value is "النظام (تلقائيًا)", which would be a claim about how the record
 *   was made rather than something read from it.
 * - **"حالة الاختبار"** (questions, answered, final mark) - an attendance
 *   record carries no quiz. The quiz endpoints are keyed by lesson or
 *   submission id, neither of which this payload reports.
 * - **"عرض محتوى الدرس" / "تنزيل محتوى الاختبار"** - there is no `lessonId` on
 *   the record to open, and no download route anywhere in the API. The frame
 *   already greys the second one out; the first would be a filled call to
 *   action that goes nowhere.
 *
 * **What it draws that the frame does not.** The payload carries `notes`, which
 * the log used to show in its own column - the column this drawer replaces. The
 * note moves in here rather than being dropped on the floor.
 *
 * **Scale.** The frame is a 546-wide artboard setting its title at 32 and its
 * body at 16; the drawer renders at 452 at most. Sizes are stepped down to the
 * portal's own scale the way the assignment drawer's are, so the panel fits its
 * own width.
 */

/** The frame's own tints, which no token in the project matches. */
const STRIP_TINT = "bg-[rgba(229,191,233,0.2)]";
const DISC_TINT = "bg-[rgba(215,131,213,0.48)] text-white";

/** Label ink and value ink, both the frame's. */
const LABEL = "text-[#999da2]";
const VALUE = "text-[#1a1518]";

/**
 * The session's own clock, parsed out of the one string the API sends.
 *
 * `time` arrives pre-formatted as a Latin range - "8:00 - 8:45 AM", sometimes
 * with a meridiem on each side - and it is the only clock in the payload. The
 * frame wants three things from it: the range itself, a duration, and the two
 * ends as separate rows.
 *
 * The meridiem is inherited backwards when the opening time omits it, which is
 * the common shape: in "11:00 - 11:45 AM" the AM belongs to both.
 *
 * Everything is `null` for a string this cannot read, and each row that depends
 * on it is then left out rather than showing a guess.
 */
function parseSessionClock(time: string | null | undefined) {
  const empty = { start: null, end: null, minutes: null } as const;
  if (!time) return empty;

  const parts = time.split(/[-–—]/);
  if (parts.length !== 2) return empty;

  const read = (piece: string) => {
    const match = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(piece.trim());
    if (!match) return null;
    const meridiem = match[3]?.toUpperCase() as "AM" | "PM" | undefined;
    return {
      hours: Number(match[1]),
      minutes: Number(match[2]),
      meridiem,
      text: match[0].trim(),
    };
  };

  const from = read(parts[0]);
  const to = read(parts[1]);
  if (!from || !to) return empty;

  const meridiem = from.meridiem ?? to.meridiem;
  const to24 = (hours: number, mark: "AM" | "PM" | undefined) => {
    if (!mark) return hours;
    if (mark === "PM") return hours === 12 ? 12 : hours + 12;
    return hours === 12 ? 0 : hours;
  };

  const startMinutes = to24(from.hours, meridiem) * 60 + from.minutes;
  const endMinutes = to24(to.hours, to.meridiem ?? meridiem) * 60 + to.minutes;
  const span = endMinutes - startMinutes;

  return {
    /* The meridiem is folded back onto the opening time so the row reads on its
       own - "11:00" with the AM two rows away is not a time. */
    start: meridiem && !from.meridiem ? `${from.text} ${meridiem}` : from.text,
    end: to.text,
    minutes: span > 0 ? span : null,
  };
}

/** One label/value line: glyph and label lead, value closes the row. */
function DetailRow({
  icon,
  label,
  value,
  dir,
}: {
  icon: IconName;
  label: string;
  value: string;
  /** Latin runs (a clock) need their own direction inside the RTL row. */
  dir?: "ltr";
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={cn("flex shrink-0 items-center gap-2 text-sm", LABEL)}>
        <Icon name={icon} size={16} />
        {label}
      </span>
      <span className={cn("truncate text-sm font-medium", VALUE)} dir={dir}>
        {value}
      </span>
    </div>
  );
}

export function AttendanceDetailDrawer({
  record,
  student,
  onClose,
}: {
  /** The row being inspected, or null when the drawer is closed. */
  record: AttendanceRecord | null;
  student: GuardianAttendance["student"] | undefined;
  onClose: () => void;
}) {
  const attended = isPresent(record?.status);
  const late = isLate(record?.status);
  const clock = parseSessionClock(record?.time);

  /* Tint, glyph and heading all follow the result. The frame only draws the
     attended case - a green card reading "مكتمل" - and a green card over an
     absence would say the opposite of the row that opened it. */
  const outcome = late
    ? {
        card: "bg-warning/10 border-warning/30",
        chip: "bg-warning text-white",
        icon: "clock" as IconName,
      }
    : attended
      ? {
          card: "bg-[rgba(236,255,242,0.76)] border-[#ededed]",
          chip: "bg-success text-success-foreground",
          icon: "success" as IconName,
        }
      : {
          card: "bg-destructive/5 border-destructive/20",
          chip: "bg-destructive text-white",
          icon: "close" as IconName,
        };

  const name = student?.fullName ?? "الطالب";
  const sentence = late
    ? `سُجِّل حضور ${name} متأخرًا في هذه الحصة.`
    : attended
      ? `تم تسجيل حضور ${name} في هذه الحصة.`
      : `لم يُسجَّل حضور ${name} في هذه الحصة.`;

  /* The frame's "6-1". The payload names the class in `className`, and falls
     back to the grade when the class itself is not named. */
  const classLabel = student?.className || student?.gradeLevel || "";

  return (
    <Dialog open={record !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent placement="drawer" showClose={false} className="gap-0 px-5 py-6">
        <div className="flex shrink-0 items-center justify-between gap-6">
          <DialogTitle className="text-[20px] leading-normal font-bold text-black">
            التفاصيل
          </DialogTitle>

          <DialogClose
            aria-label="إغلاق"
            className="hover:bg-muted focus-visible:ring-ring shrink-0 rounded-xs p-1 transition-colors outline-none focus-visible:ring-2"
          >
            <Icon name="close" size={20} />
          </DialogClose>
        </div>

        <DialogDescription className="sr-only">
          {record
            ? `${record.subjectName} - ${displayDate(record.dateText)}`
            : "تفاصيل الحصة"}
        </DialogDescription>

        {record ? (
          <div className="border-border mt-5 flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto rounded-md border p-4">
            {/* Subject strip: the disc and the subject lead, the result closes
                the row - the frame's own arrangement. */}
            <div
              className={cn(
                "flex items-center justify-between gap-4 rounded-md p-3",
                STRIP_TINT,
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "flex size-14 shrink-0 items-center justify-center rounded-full",
                    DISC_TINT,
                  )}
                >
                  <Icon name="lessons" size={24} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-lg font-semibold text-black">
                    {record.subjectName}
                  </span>
                  <span className="block truncate text-sm text-[#606085]">
                    {record.teacherName}
                  </span>
                </span>
              </div>

              <TonePill
                tone={late ? "warning" : attended ? "success" : "danger"}
              >
                {statusLabel(record.status, record.statusText)}
              </TonePill>
            </div>

            <div className="flex flex-col gap-4 px-1">
              <DetailRow
                icon="schedule"
                label="التاريخ"
                value={displayDate(record.dateText)}
              />
              {record.time ? (
                <DetailRow
                  icon="clock"
                  label="الوقت"
                  value={record.time}
                  dir="ltr"
                />
              ) : null}
              <DetailRow
                icon="monitor"
                label="نمط الحصة"
                value={sessionModeAr(record.sessionType)}
              />
              {/* Computed from the range above, not reported - so it is only
                  drawn when that range could actually be read. */}
              {clock.minutes !== null ? (
                <DetailRow
                  icon="timer"
                  label="مدة الدرس"
                  value={countUnit(clock.minutes, "minute")}
                />
              ) : null}
              {classLabel ? (
                <DetailRow icon="parents" label="الصف" value={classLabel} />
              ) : null}
            </div>

            <div className="border-border flex flex-col gap-4 border-t pt-5">
              <h3 className="text-base font-bold text-black">حالة الحضور</h3>

              <div
                className={cn(
                  "flex items-center gap-3 rounded-md border p-3",
                  outcome.card,
                )}
              >
                <span
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-full",
                    outcome.chip,
                  )}
                >
                  <Icon name={outcome.icon} size={26} />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-black">
                    {late || !attended
                      ? statusLabel(record.status, record.statusText)
                      : "مكتمل"}
                  </span>
                  <span className="text-muted-foreground block text-sm">
                    {sentence}
                  </span>
                </span>
              </div>

              {/* The two ends of the session's own window. The API records
                  attendance per session and reports no turnstile reading, so
                  these are the scheduled bounds the record was filed against -
                  which is the only "entry" and "exit" this system has. */}
              {clock.start && clock.end ? (
                <div className="flex flex-col gap-4 px-1">
                  <DetailRow
                    icon="clock"
                    label="وقت الدخول"
                    value={clock.start}
                    dir="ltr"
                  />
                  <DetailRow
                    icon="clock"
                    label="وقت الخروج"
                    value={clock.end}
                    dir="ltr"
                  />
                </div>
              ) : null}
            </div>

            {/* Not in the frame, but the payload carries it and the column it
                used to sit in is now this drawer's trigger. */}
            {record.notes ? (
              <div className="border-border flex flex-col gap-2 border-t pt-5">
                <h3 className="text-base font-bold text-black">ملاحظات</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {record.notes}
                </p>
              </div>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
