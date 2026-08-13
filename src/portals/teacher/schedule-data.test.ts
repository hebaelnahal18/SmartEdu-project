import { describe, expect, it } from "vitest";
import {
  addDays,
  clock,
  hourRange,
  isoDate,
  MIN_BLOCK_H,
  mondayOf,
  parseHours,
  ROW_H,
  toCategories,
  toEntries,
  TONES,
} from "@/portals/teacher/schedule-data";
import type { TeacherCalendarItem } from "@/api/types/teacher";

/**
 * `/api/TeacherDashboard/calendar` declares a bare `200 OK` in swagger, so the
 * shape below is the one captured from the live T300 account rather than a
 * generated model. These cover what happens when any of it is missing.
 */

const item = (over: Partial<TeacherCalendarItem> = {}): TeacherCalendarItem => ({
  sourceId: 1,
  type: "LiveClass",
  categoryLabel: "حصة مباشرة",
  colorKey: "live-class",
  title: "الرياضيات",
  description: "قاعة 1",
  subjectId: 1,
  subjectName: "الرياضيات",
  schoolClassId: 1,
  className: "الصف الأول - أ",
  // 2026-08-09 is a Sunday: the last column of a Monday-first week.
  date: "2026-08-09T00:00:00",
  startTime: "08:00:00",
  endTime: "08:45:00",
  ...over,
});

describe("parseHours", () => {
  it("reads a TimeSpan", () => {
    expect(parseHours("08:00:00")).toBe(8);
    expect(parseHours("13:30:00")).toBe(13.5);
  });

  it("rejects nonsense instead of producing NaN", () => {
    expect(parseHours(null)).toBeNull();
    expect(parseHours("")).toBeNull();
    expect(parseHours("not-a-time")).toBeNull();
    expect(parseHours("99:00:00")).toBeNull();
  });
});

describe("clock", () => {
  it("renders the frame's Arabic-Indic 12-hour format", () => {
    expect(clock(8)).toBe("٠٨:٠٠ ص");
    expect(clock(13)).toBe("٠١:٠٠ م");
    expect(clock(12)).toBe("١٢:٠٠ م");
    expect(clock(8.75)).toBe("٠٨:٤٥ ص");
  });
});

describe("isoDate", () => {
  it("formats in local time, not UTC", () => {
    // `toISOString()` would send the 9th for anyone east of Greenwich.
    expect(isoDate(new Date(2026, 7, 10))).toBe("2026-08-10");
    expect(isoDate(new Date(2026, 0, 1))).toBe("2026-01-01");
  });
});

describe("mondayOf / week boundaries", () => {
  const shift = (d: Date, weeks: number) => mondayOf(addDays(mondayOf(d), weeks * 7));

  it("walks back to Monday from any day", () => {
    expect(mondayOf(new Date(2026, 7, 9)).getDate()).toBe(3); // Sunday -> prior Mon
    expect(mondayOf(new Date(2026, 7, 10)).getDate()).toBe(10);
  });

  it("crosses December into January and back", () => {
    const next = shift(new Date(2026, 11, 28), 1);
    expect([next.getFullYear(), next.getMonth(), next.getDate()]).toEqual([2027, 0, 4]);
    const prev = shift(new Date(2027, 0, 4), -1);
    expect([prev.getFullYear(), prev.getMonth(), prev.getDate()]).toEqual([2026, 11, 28]);
  });

  it("is stable across a forward-then-back round trip", () => {
    const start = mondayOf(new Date(2026, 7, 10));
    expect(shift(shift(start, 5), -5).getTime()).toBe(start.getTime());
  });
});

describe("toEntries", () => {
  it("maps the live payload without losing anything", () => {
    const { placed, dropped } = toEntries([item()]);
    expect(dropped).toBe(0);
    expect(placed[0]).toMatchObject({
      day: 6,
      start: 8,
      end: 8.75,
      category: "حصة مباشرة",
      title: "الرياضيات",
      detail: "قاعة 1",
      className: "الصف الأول - أ",
    });
  });

  it("derives the column from the item's own date, not a weekday name", () => {
    const monday = toEntries([item({ date: "2026-08-10T00:00:00" })]).placed[0];
    const thursday = toEntries([item({ date: "2026-08-13T00:00:00" })]).placed[0];
    expect([monday.day, thursday.day]).toEqual([0, 3]);
  });

  it("drops an item with an unreadable date or start, and counts it", () => {
    const { placed, dropped } = toEntries([
      item(),
      item({ sourceId: 2, date: "not-a-date" }),
      item({ sourceId: 3, startTime: "" }),
    ]);
    expect(placed).toHaveLength(1);
    expect(dropped).toBe(2);
  });

  it("falls back to an hour when the end time is missing or backwards", () => {
    const { placed } = toEntries([
      item({ endTime: "" }),
      item({ sourceId: 2, startTime: "10:00:00", endTime: "09:00:00" }),
    ]);
    expect(placed.map((e) => e.end)).toEqual([9, 11]);
  });

  it("never renders undefined when optional text is absent", () => {
    const { placed } = toEntries([
      item({ description: undefined as unknown as string }),
    ]);
    expect(placed[0].detail).toBe("");
  });

  it("survives an empty or absent payload", () => {
    expect(toEntries([])).toEqual({ placed: [], dropped: 0 });
    expect(toEntries(undefined)).toEqual({ placed: [], dropped: 0 });
  });

  it("keys each row by type and id, since sourceId repeats across types", () => {
    const { placed } = toEntries([
      item({ type: "LiveClass", sourceId: 1 }),
      item({ type: "Assignment", sourceId: 1, startTime: "11:00:00", endTime: "12:00:00" }),
    ]);
    expect(new Set(placed.map((e) => e.id)).size).toBe(2);
  });

  it("gives one colour per category and keeps it all week", () => {
    const { placed } = toEntries([
      item({ sourceId: 1 }),
      item({ sourceId: 2, date: "2026-08-11T00:00:00" }),
      item({
        sourceId: 3,
        type: "Assignment",
        colorKey: "assignment",
        categoryLabel: "واجب منزلي",
      }),
    ]);
    const live = placed.filter((e) => e.category === "حصة مباشرة");
    const work = placed.filter((e) => e.category === "واجب منزلي");
    expect(live[0].tone).toBe(live[1].tone);
    expect(work[0].tone).not.toBe(live[0].tone);
    for (const e of placed) expect(TONES[e.tone]).toBeDefined();
  });

  it("gives overlapping items their own track", () => {
    const { placed } = toEntries([
      item({ sourceId: 1, startTime: "08:00:00", endTime: "10:00:00" }),
      item({ sourceId: 2, startTime: "09:00:00", endTime: "11:00:00" }),
    ]);
    expect(placed.map((e) => e.lane).sort()).toEqual([0, 1]);
    expect(placed.every((e) => e.lanes === 2)).toBe(true);
  });

  it("keeps the live 45-minute pair in one track without colliding", () => {
    const { placed } = toEntries([
      item({ sourceId: 1, startTime: "08:00:00", endTime: "08:45:00" }),
      item({ sourceId: 2, startTime: "09:00:00", endTime: "09:45:00" }),
    ]);
    expect(placed.every((e) => e.lane === 0 && e.lanes === 1)).toBe(true);
    expect(placed[0].start * ROW_H + MIN_BLOCK_H).toBeLessThanOrEqual(
      placed[1].start * ROW_H,
    );
  });
});

describe("hourRange", () => {
  it("keeps the frame's window when everything fits", () => {
    expect(hourRange(toEntries([item()]).placed)).toEqual({
      startHour: 8,
      endHour: 17,
    });
  });

  it("widens for an item outside the frame's window", () => {
    const { placed } = toEntries([
      item({ sourceId: 1, startTime: "06:30:00", endTime: "07:30:00" }),
      item({ sourceId: 2, startTime: "18:00:00", endTime: "19:30:00" }),
    ]);
    expect(hourRange(placed)).toEqual({ startHour: 6, endHour: 20 });
  });

  it("has a usable range with nothing scheduled", () => {
    expect(hourRange([])).toEqual({ startHour: 8, endHour: 17 });
  });
});

describe("toCategories", () => {
  it("counts the API's own categories", () => {
    const { placed } = toEntries([
      item({ sourceId: 1 }),
      item({ sourceId: 2, startTime: "09:00:00", endTime: "09:45:00" }),
      item({
        sourceId: 3,
        type: "Assignment",
        colorKey: "assignment",
        categoryLabel: "واجب منزلي",
        startTime: "11:00:00",
        endTime: "12:00:00",
      }),
    ]);
    expect(toCategories(placed)).toEqual([
      { category: "حصة مباشرة", count: 2, tone: 0 },
      { category: "واجب منزلي", count: 1, tone: 1 },
    ]);
  });

  it("is empty when nothing is scheduled", () => {
    expect(toCategories([])).toEqual([]);
  });
});
