import { useMemo, useState } from "react";
import { useEntered } from "@/components/motion/useEntered";
import { Icon } from "@/components/icons";
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeacherCalendar } from "@/hooks/api/useTeacher";
import { CreateScheduleEntryDialog } from "@/portals/teacher/components/CreateScheduleEntryDialog";
import {
  addDays,
  clock,
  DAYS,
  hourRange,
  isoDate,
  MIN_BLOCK_H,
  mondayOf,
  ROW_H,
  sameDay,
  toCategories,
  toEntries,
  TONES,
  type Entry,
} from "@/portals/teacher/schedule-data";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Day column floor.
 *
 * 64px, within two pixels of the frame's own 65.75px column. A wider floor pushed سبت and أحد off the
 * side of an ordinary laptop screen, so a week with classes on those days read
 * as empty. At this width the full week fits from roughly 1360px up and the
 * grid only scrolls sideways below that.
 */
const MIN_COL = "4rem";

const MONTH_FMT = new Intl.DateTimeFormat("ar-EG", { month: "long" });

/**
 * The teacher's weekly timetable (الجدول), frame `3153:3716`.
 *
 * Two columns: the timetable card at the inline-start edge (the right, in
 * Arabic) and a narrow column carrying the month calendar and the category
 * legend at the inline-end. That is the frame's own order - it draws the
 * calendar on the left of an RTL page - so the timetable is first in the DOM.
 *
 * **Data.** `/api/TeacherDashboard/calendar?weekStart=` - the one endpoint
 * shaped for this screen. It is resolved from the bearer token, so no teacher
 * id is needed; it names its own subjects and classes; it dates each
 * occurrence rather than repeating a weekly pattern; and it carries the
 * category the legend lists. Because it answers per week, moving between weeks
 * is a request rather than a client-side filter.
 *
 * **Two places the frame contradicts itself, and what is done about them.**
 *
 * 1. It draws seven day columns inside 532px (76px each) but event cards 270px
 *    wide, overlapping three columns apiece. Both cannot hold. The card design
 *    is the part with content in it, so the columns keep a minimum width and
 *    the grid scrolls horizontally - which is also what makes the screen
 *    usable below a desktop width.
 * 2. Its rows are 72px but its event cards are 110px tall, so in the frame a
 *    one-hour class overflows into the next hour. With real data that would
 *    overlap the next class, so the row is the card's height instead. Every
 *    other measurement is the frame's.
 */

export default function TeacherSchedulePage() {
  const [anchor, setAnchor] = useState(() => new Date());
  const [adding, setAdding] = useState(false);
  const monday = useMemo(() => mondayOf(anchor), [anchor]);
  const calendar = useTeacherCalendar(isoDate(monday));
  const today = useMemo(() => new Date(), []);

  return (
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الجدول" backLabel="العودة للرئيسية" />

      {/* The shell's topbar already carries this page's h1, so the frame's
          32px title is the level below it rather than a second h1. */}
      <h2 className="text-start text-[32px] leading-tight font-bold text-[#0b0b0b]">
        الجدول
      </h2>

      <QueryBoundary
        query={calendar}
        fallback={
          <div className="flex flex-col items-start gap-[29px] xl:flex-row">
            <Skeleton className="h-[520px] w-full rounded-[24px] xl:flex-1" />
            <div className="flex w-full flex-col gap-6 xl:w-[347px]">
              <Skeleton className="h-14 w-full rounded-[12px]" />
              <Skeleton className="h-[369px] w-full rounded-[24px]" />
              <Skeleton className="h-[220px] w-full rounded-[24px]" />
            </div>
          </div>
        }
      >
        {(data) => {
          const { placed, dropped } = toEntries(data?.items);
          const categories = toCategories(placed);

          return (
            <div className="flex flex-col items-start gap-[29px] xl:flex-row">
              <ScheduleCard
                entries={placed}
                monday={monday}
                today={today}
                anchor={anchor}
                dropped={dropped}
                onShift={(weeks) => setAnchor((d) => addDays(mondayOf(d), weeks * 7))}
              />

              <div className="flex w-full shrink-0 flex-col gap-6 xl:w-[347px]">
                <AddEventButton onClick={() => setAdding(true)} />
                <MonthCalendar
                  anchor={anchor}
                  today={today}
                  onPick={setAnchor}
                  onShiftMonth={(months) =>
                    setAnchor((d) => {
                      const out = new Date(d);
                      out.setDate(1);
                      out.setMonth(out.getMonth() + months);
                      return out;
                    })
                  }
                />
                <CategoryList items={categories} />
              </div>
            </div>
          );
        }}
      </QueryBoundary>

      {/* Outside the boundary so a calendar refetch after a successful save
          does not unmount the dialog mid-close. */}
      <CreateScheduleEntryDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}

/**
 * "إضافة حدث جديد".
 *
 * Opens `CreateScheduleEntryDialog`, which posts to
 * `/api/Schedules/my-schedule`. The frame draws the button but no dialog, so
 * the form follows this portal's other creation forms rather than inventing a
 * layout of its own.
 */
function AddEventButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="se-press focus-visible:ring-ring flex w-full items-center justify-center gap-3 rounded-[12px] bg-[#b659ff] p-4 text-base font-semibold text-white outline-none focus-visible:ring-2"
    >
      {/* Icon first: in RTL that puts it at the trailing edge of the pair,
          which is where the frame draws it. */}
      <Icon name="add" size={24} />
      إضافة حدث جديد
    </button>
  );
}

function ScheduleCard({
  entries,
  monday,
  today,
  anchor,
  dropped,
  onShift,
}: {
  entries: Entry[];
  monday: Date;
  today: Date;
  anchor: Date;
  dropped: number;
  onShift: (weeks: number) => void;
}) {
  const weekNumber = Math.floor((monday.getDate() - 1) / 7) + 1;
  const { startHour, endHour } = hourRange(entries);
  const rows = endHour - startHour;

  return (
    <section
      aria-labelledby="schedule-heading"
      className="w-full min-w-0 rounded-[24px] border border-[#dadada] bg-white p-6 xl:flex-1"
    >
      {/* Title row: name at the inline-start edge, then the week, then the
          two week controls - the frame's own order, right to left. */}
      <div className="flex items-center gap-4">
        <h3 id="schedule-heading" className="text-[18px] font-semibold text-black">
          جدول المهام
        </h3>
        <span aria-hidden className="h-5 w-px bg-[#dadada]" />
        <p className="min-w-0 flex-1 truncate text-start text-[18px] font-semibold text-[#b659ff]">
          {`الأسبوع ${formatNumber(weekNumber)} من ${MONTH_FMT.format(monday)} ${formatNumber(monday.getFullYear(), "latin", { useGrouping: false })}`}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <WeekButton label="الأسبوع السابق" icon="chevronStart" onClick={() => onShift(-1)} />
          <WeekButton label="الأسبوع التالي" icon="chevronEnd" onClick={() => onShift(1)} />
        </div>
      </div>

      {/* The grid scrolls as one piece so the day headings stay above their
          own column. `overflow-y-hidden` is deliberate: setting overflow on one
          axis makes the other compute to `auto`, and the half-line overhang of
          the first and last time labels was enough to raise a second scrollbar
          that swallowed the page's own scrolling. The padding below gives that
          overhang somewhere to sit so nothing is clipped. */}
      <WeekGrid weekKey={monday.toISOString().slice(0, 10)}>
        <div className="min-w-max py-3">
          {/* The time gutter is first in both rows: in RTL that pins it to the
              right-hand edge, which is the side the frame puts it on. */}
          <div className="flex gap-4">
            <p className="w-[69px] shrink-0 py-4 text-base text-[#9aa0a6]">
              الوقت
            </p>
            <div className="flex flex-1 gap-4">
              {DAYS.map((day, i) => {
                const date = addDays(monday, i);
                const active = sameDay(date, anchor);
                return (
                  <div
                    key={day.long}
                    style={{ minWidth: MIN_COL }}
                    className={cn(
                      "flex flex-1 flex-col gap-1 py-4 text-center",
                      active ? "text-[#a839ff]" : "text-[#9aa0a6]",
                    )}
                  >
                    <span className="text-[18px] font-semibold">
                      {formatNumber(date.getDate())}
                    </span>
                    <span className="text-base">{day.long}</span>
                    {sameDay(date, today) ? (
                      <span className="sr-only">اليوم</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex gap-4">
            {/* Time gutter: each label is centred on its own rule, as the
                frame sets it. */}
            <div
              className="relative w-[69px] shrink-0"
              style={{ height: rows * ROW_H }}
            >
              {Array.from({ length: rows + 1 }, (_, i) => (
                <span
                  key={i}
                  className="absolute inset-x-0 -translate-y-1/2 text-base whitespace-nowrap text-[#9aa0a6]"
                  style={{ top: i * ROW_H }}
                >
                  {clock(startHour + i)}
                </span>
              ))}
            </div>

            {/* Day columns. Each is its own positioning context, so an event
                is placed by time inside the day it belongs to. */}
            <div
              className="relative flex flex-1 gap-4"
              style={{ height: rows * ROW_H }}
            >
              {/* Hour rules, drawn across every column. */}
              {Array.from({ length: rows + 1 }, (_, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="absolute inset-x-0 h-px bg-[#ececec]"
                  style={{ top: i * ROW_H }}
                />
              ))}

              {DAYS.map((day, i) => (
                <div
                  key={day.long}
                  style={{ minWidth: MIN_COL }}
                  className="relative flex-1"
                >
                  {entries
                    .filter((e) => e.day === i)
                    .map((e) => (
                      <EventBlock key={e.id} entry={e} startHour={startHour} />
                    ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </WeekGrid>

      {entries.length === 0 ? (
        <EmptyState message="لا توجد حصص مجدولة في هذا الأسبوع" />
      ) : null}

      {dropped > 0 ? (
        <p className="text-muted-foreground mt-4 text-start text-sm">
          {`${formatNumber(dropped)} من المواعيد لم تُعرض لعدم اكتمال تاريخها أو وقتها`}
        </p>
      ) : null}
    </section>
  );
}

function WeekButton({
  label,
  icon,
  onClick,
}: {
  label: string;
  icon: "chevronStart" | "chevronEnd";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="se-press focus-visible:ring-ring flex size-6 items-center justify-center rounded-[6px] border border-[#9aa0a6] text-[#9aa0a6] outline-none hover:text-black focus-visible:ring-2"
    >
      <Icon name={icon} size={14} />
    </button>
  );
}

/**
 * One class on the grid.
 *
 * Top and height come from the clock, so a 90-minute class is drawn half again
 * as tall as an hour one rather than being rounded to a slot.
 */
function EventBlock({
  entry,
  startHour,
}: {
  entry: Entry;
  startHour: number;
}) {
  const tone = TONES[entry.tone];
  const top = (entry.start - startHour) * ROW_H;
  const height = Math.max((entry.end - entry.start) * ROW_H, MIN_BLOCK_H);
  // Logical inset, so the tracks read right-to-left with the page rather than
  // being flipped back by a transform.
  const width = 100 / entry.lanes;

  return (
    <article
      aria-label={`${entry.category} · ${entry.title} · ${entry.className} · ${clock(entry.start)} - ${clock(entry.end)}`}
      className="absolute flex flex-col gap-3 overflow-hidden rounded-[16px] px-3 py-4"
      style={{
        top,
        height,
        backgroundColor: tone.bg,
        insetInlineStart: `${entry.lane * width}%`,
        width: entry.lanes > 1 ? `calc(${width}% - 4px)` : "100%",
      }}
    >
      <div className="flex items-start gap-1">
        {/* The frame's overflow affordance. It opens nothing in the design, so
            it is drawn rather than made into a control that leads nowhere. */}
        <span aria-hidden className="text-muted-foreground order-last shrink-0">
          <Icon name="more" size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-[2px]"
              style={{ backgroundColor: tone.chip }}
            />
            <p
              title={entry.category}
              className="min-w-0 flex-1 truncate text-start text-sm text-black"
            >
              {entry.category}
            </p>
          </div>
          <p
            title={[entry.title, entry.className, entry.detail]
              .filter(Boolean)
              .join(" · ")}
            className="truncate text-start text-base text-black"
          >
            {entry.title}
          </p>
        </div>
      </div>
      <p className="truncate text-start text-sm text-[#9aa0a6]">
        {`${clock(entry.start)} - ${clock(entry.end)}`}
      </p>
    </article>
  );
}

/**
 * The month calendar.
 *
 * `dir="ltr"` on the grid: the frame lays its columns out اث → أح from left to
 * right and its dates ascending the same way, which is a left-to-right grid
 * sitting in a right-to-left page. The heading above it stays with the page.
 */
function MonthCalendar({
  anchor,
  today,
  onPick,
  onShiftMonth,
}: {
  anchor: Date;
  today: Date;
  onPick: (date: Date) => void;
  onShiftMonth: (months: number) => void;
}) {
  const cells = useMemo(() => {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const start = mondayOf(first);
    // Six rows always: a month never needs more, and a fixed height stops the
    // card resizing as the reader pages through the year.
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }, [anchor]);

  return (
    <section
      aria-label="التقويم"
      className="flex flex-col gap-4 rounded-[24px] border border-[#dadada] bg-white py-6"
    >
      <div className="flex items-center px-4">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          aria-label="الشهر السابق"
          className="focus-visible:ring-ring rounded-xs text-black outline-none focus-visible:ring-2"
        >
          <Icon name="chevronStart" size={24} />
        </button>
        <p className="flex-1 text-center text-[18px] font-semibold text-black">
          {`${MONTH_FMT.format(anchor)} ${formatNumber(anchor.getFullYear(), "arabic", { useGrouping: false })}`}
        </p>
        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          aria-label="الشهر التالي"
          className="focus-visible:ring-ring rounded-xs text-black outline-none focus-visible:ring-2"
        >
          <Icon name="chevronEnd" size={24} />
        </button>
      </div>

      <div dir="ltr" className="flex flex-col gap-4 px-4">
        <div className="flex gap-2">
          {DAYS.map((d) => (
            <p
              key={d.short}
              className="flex-1 text-center text-base font-semibold text-[#bdc1c6]"
            >
              {d.short}
            </p>
          ))}
        </div>

        {Array.from({ length: 6 }, (_, row) => (
          <div key={row} className="flex gap-2">
            {cells.slice(row * 7, row * 7 + 7).map((date) => {
              const outside = date.getMonth() !== anchor.getMonth();
              const selected = sameDay(date, anchor);
              return (
                <button
                  key={date.toISOString()}
                  type="button"
                  onClick={() => onPick(date)}
                  aria-current={sameDay(date, today) ? "date" : undefined}
                  aria-pressed={selected}
                  className={cn(
                    "focus-visible:ring-ring flex h-9 flex-1 items-center justify-center rounded-full text-base outline-none focus-visible:ring-2",
                    selected
                      ? "bg-[#b659ff] font-medium text-white"
                      : outside
                        ? "text-[#9aa0a6] hover:bg-neutral-100"
                        : "text-black hover:bg-neutral-100",
                  )}
                >
                  {formatNumber(date.getDate())}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

/** The legend: one row per subject on the grid, with how many sessions it has. */
function CategoryList({
  items,
}: {
  items: { category: string; count: number; tone: number }[];
}) {
  return (
    <section
      aria-labelledby="schedule-categories"
      className="flex flex-col gap-5 rounded-[24px] border border-[#dadada] bg-white p-6"
    >
      <div className="flex items-center">
        <h3
          id="schedule-categories"
          className="flex-1 text-start text-[18px] font-semibold text-black"
        >
          قائمة الفئات
        </h3>
        <span aria-hidden className="text-[#b659ff]">
          <Icon name="add" size={35} />
        </span>
      </div>

      {items.length === 0 ? (
        <EmptyState message="لا توجد فئات لعرضها" className="py-4" />
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map(({ category, count, tone }) => (
            <li key={category} className="flex items-center gap-3">
              {/* Chip, label, counter: in RTL that lands the chip at the
                  inline-start edge and the counter at the far end, as drawn. */}
              <span
                aria-hidden
                className="size-3 shrink-0 rounded-[2px]"
                style={{ backgroundColor: TONES[tone].chip }}
              />
              <p
                title={category}
                className="min-w-0 flex-1 truncate text-start text-base text-black"
              >
                {category}
              </p>
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm text-black">
                {formatNumber(count)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * The week grid, faded once when the week changes.
 *
 * Keyed on the Monday, so stepping to the next week reads as a change rather
 * than a flicker - and a refetch of the *same* week does not touch it. The
 * grid does not slide: it scrolls horizontally on narrow screens, and a
 * sliding grid inside a scrolling one fights the user's own gesture.
 *
 * Motion only - the fetch is driven by `weekStart` exactly as before, and
 * nothing here delays it.
 */
function WeekGrid({
  weekKey,
  children,
}: {
  weekKey: string;
  children: React.ReactNode;
}) {
  return <WeekGridInner key={weekKey}>{children}</WeekGridInner>;
}

function WeekGridInner({ children }: { children: React.ReactNode }) {
  const entered = useEntered();

  return (
    <div
      data-entered={entered ? "true" : "false"}
      className="se-swap mt-6 -mx-2 overflow-x-auto overflow-y-hidden px-2"
    >
      {children}
    </div>
  );
}
