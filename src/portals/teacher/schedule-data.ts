import type { TeacherCalendarItem } from "@/api/types/teacher";
import { formatNumber } from "@/lib/format";

/**
 * Turning `/api/TeacherDashboard/calendar` into something a weekly grid can
 * draw.
 *
 * Kept apart from the page so the mapping - which is where an unparseable
 * `TimeSpan` or a date outside the requested week would otherwise reach the
 * screen - can be tested without rendering anything.
 */

/** Hours the frame's grid covers: ٠٨:٠٠ ص through ٠٥:٠٠ م. */
const START_HOUR = 8;
const END_HOUR = 17;

/**
 * Row height.
 *
 * The frame's grid rhythm is 72px and its event card is 110px, so in the frame
 * a one-hour class overflows into the next hour. With real data that would
 * overlap the next class, so the row is the card's height instead.
 */
export const ROW_H = 112;

/**
 * Shortest a block may be drawn: the frame's own card height.
 *
 * The real timetable runs 45-minute periods, which at this scale is 84px -
 * less than the card's own text needs, so the time line was being clipped.
 * 110px fits it and still clears the next hour.
 */
export const MIN_BLOCK_H = 110;

/** The same floor expressed in hours, for deciding what visually overlaps. */
const MIN_BLOCK_HOURS = MIN_BLOCK_H / ROW_H;

/**
 * The week, Monday first.
 *
 * Both the frame's calendar (اث → أح, left to right) and its timetable
 * (اثنين → أحد, right to left) start on Monday.
 */
export const DAYS = [
  { long: "اثنين", short: "اث" },
  { long: "ثلاثاء", short: "ثل" },
  { long: "أربعاء", short: "أر" },
  { long: "خميس", short: "خم" },
  { long: "جمعة", short: "جم" },
  { long: "سبت", short: "سب" },
  { long: "أحد", short: "أح" },
];

/**
 * The frame's three event tints.
 *
 * Presentation only: the API names a category and gives it a stable
 * `colorKey`, but no colour, so the mapping from key to tint lives here and
 * cycles for a category the frame never drew.
 */
export const TONES = [
  { bg: "#fff5f1", chip: "#fc4b0e" },
  { bg: "#f1efff", chip: "#725dff" },
  { bg: "rgba(236,166,34,0.15)", chip: "#eeb13e" },
];

/** `.NET` serialises a `TimeSpan` as `"08:00:00"`. */
export function parseHours(value: string | null | undefined): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec((value ?? "").trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h + m / 60;
}

const pad = (n: number) =>
  formatNumber(n, "arabic", { minimumIntegerDigits: 2, useGrouping: false });

/** `٠٨:٠٠ ص` - the frame's clock format, in Arabic-Indic digits. */
export function clock(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  const suffix = h < 12 ? "ص" : "م";
  return `${pad(h % 12 || 12)}:${pad(m)} ${suffix}`;
}

/** The Monday of the week `date` falls in. */
export function mondayOf(date: Date): Date {
  const out = new Date(date);
  // `getDay()` is Sunday-first; shift so Monday is 0.
  const offset = (out.getDay() + 6) % 7;
  out.setDate(out.getDate() - offset);
  out.setHours(0, 0, 0, 0);
  return out;
}

export function addDays(date: Date, n: number): Date {
  const out = new Date(date);
  out.setDate(out.getDate() + n);
  return out;
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * `YYYY-MM-DD` in local time, for the `weekStart` query parameter.
 *
 * Deliberately not `toISOString()`, which converts to UTC first and so sends
 * the previous day for anyone east of Greenwich - the whole week would be off
 * by one.
 */
export function isoDate(date: Date): string {
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

/** One calendar entry, positioned. */
export interface Entry {
  id: string;
  /** Monday-first column index, derived from the item's own date. */
  day: number;
  start: number;
  end: number;
  /** The API's category name, e.g. "حصة مباشرة". */
  category: string;
  title: string;
  /** Room, or the assignment's own description. May be empty. */
  detail: string;
  className: string;
  tone: number;
  /** Which of its day's side-by-side tracks this sits in; see `withLanes`. */
  lane: number;
  /** How many tracks that day needs, so a block knows how wide to be. */
  lanes: number;
}

/**
 * The hours the grid has to cover.
 *
 * The frame draws ٠٨:٠٠ ص to ٠٥:٠٠ م, but an item outside that would be
 * positioned off the grid - above the day headings, or past the bottom of the
 * card. So the frame's range is the *minimum* and real data widens it.
 */
export function hourRange(entries: Entry[]): { startHour: number; endHour: number } {
  let startHour = START_HOUR;
  let endHour = END_HOUR;
  for (const e of entries) {
    startHour = Math.min(startHour, Math.floor(e.start));
    endHour = Math.max(endHour, Math.ceil(e.end));
  }
  return { startHour, endHour };
}

/**
 * Side-by-side tracks for items that share a slot.
 *
 * Every block is absolutely positioned inside its day, so two items at the
 * same hour would otherwise be drawn exactly on top of each other and one
 * would be invisible. Each is placed in the first track already free at its
 * start time. A track is reserved to where the block visually *finishes*, not
 * to its end time - comparing end times alone would let two 30-minute periods
 * an hour apart share a track and then overlap on screen.
 */
function withLanes(entries: Entry[]): Entry[] {
  const out: Entry[] = [];

  for (let day = 0; day < DAYS.length; day++) {
    const ofDay = entries
      .filter((e) => e.day === day)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    if (!ofDay.length) continue;

    const laneEnds: number[] = [];
    const laned = ofDay.map((e) => {
      const drawnEnd = Math.max(e.end, e.start + MIN_BLOCK_HOURS);
      let lane = laneEnds.findIndex((end) => end <= e.start);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(drawnEnd);
      } else {
        laneEnds[lane] = drawnEnd;
      }
      return { ...e, lane };
    });

    for (const e of laned) out.push({ ...e, lanes: laneEnds.length });
  }

  return out;
}

/**
 * Items the screen can actually place.
 *
 * An item with an unreadable date or start time is not drawn: there is nowhere
 * on a weekly grid for it to go, and guessing a slot would tell the teacher
 * they teach at a time they do not. The count of those is returned so the
 * screen can say so rather than quietly showing a short week.
 */
export function toEntries(items: TeacherCalendarItem[] | undefined): {
  placed: Entry[];
  dropped: number;
} {
  const rows = Array.isArray(items) ? items : [];

  // Tone follows the category, so one category keeps one colour all week.
  const keys = [...new Set(rows.map((r) => r.colorKey ?? r.categoryLabel))];

  const placed: Entry[] = [];
  let dropped = 0;

  rows.forEach((row, i) => {
    const at = new Date(row.date);
    const start = parseHours(row.startTime);
    if (!Number.isFinite(at.getTime()) || start === null) {
      dropped++;
      return;
    }
    const parsedEnd = parseHours(row.endTime);
    // A missing or backwards end time still gets a readable one-hour block.
    const end = parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 1;
    const toneAt = keys.indexOf(row.colorKey ?? row.categoryLabel);

    placed.push({
      // `sourceId` is unique only within a `type`, so both are in the key.
      id: `${row.type}-${row.sourceId}-${i}`,
      day: (at.getDay() + 6) % 7,
      start,
      end,
      category: row.categoryLabel ?? "",
      title: row.title ?? "",
      detail: row.description ?? "",
      className: row.className ?? "",
      tone: (toneAt < 0 ? 0 : toneAt) % TONES.length,
      lane: 0,
      lanes: 1,
    });
  });

  return { placed: withLanes(placed), dropped };
}

/** The legend: one row per category on the grid, with how many it has. */
export function toCategories(
  entries: Entry[],
): { category: string; count: number; tone: number }[] {
  const by = new Map<string, { category: string; count: number; tone: number }>();
  for (const e of entries) {
    const seen = by.get(e.category);
    if (seen) seen.count++;
    else by.set(e.category, { category: e.category, count: 1, tone: e.tone });
  }
  return [...by.values()];
}
