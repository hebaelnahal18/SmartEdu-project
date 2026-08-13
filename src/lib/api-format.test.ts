import { describe, expect, it } from "vitest";
import {
  dateTimeAr,
  displayDate,
  displayDay,
  maskEmail,
  remainingTimeAr,
} from "./api-format";

/**
 * `remainingTimeAr` replaces the API's own `remainingTime`, which it builds in
 * English ("5 day(s)"). Arabic agrees the noun with the number rather than
 * suffixing it, so the rules are worth pinning down.
 */
describe("remainingTimeAr", () => {
  const now = Date.parse("2026-08-03T12:00:00Z");
  const inHours = (h: number) =>
    new Date(now + h * 3_600_000).toISOString();

  it("agrees the noun with the count", () => {
    expect(remainingTimeAr(inHours(24), now)).toBe("يوم");
    expect(remainingTimeAr(inHours(48), now)).toBe("يومان");
    expect(remainingTimeAr(inHours(24 * 5), now)).toBe("٥ أيام");
    // 11-99 take the singular in the accusative (تمييز منصوب), so "يومًا" and
    // not the bare "يوم" the old three-form helper fell back to. The category
    // now comes from `Intl.PluralRules`, which classifies 11 as `many`.
    expect(remainingTimeAr(inHours(24 * 11), now)).toBe("١١ يومًا");
  });

  it("steps down to hours and minutes", () => {
    expect(remainingTimeAr(inHours(1), now)).toBe("ساعة");
    expect(remainingTimeAr(inHours(2), now)).toBe("ساعتان");
    expect(remainingTimeAr(inHours(5), now)).toBe("٥ ساعات");
    expect(remainingTimeAr(new Date(now + 90_000).toISOString(), now)).toBe(
      "دقيقة",
    );
  });

  it("reports a passed due date as overdue, never as a negative", () => {
    expect(remainingTimeAr(inHours(-1), now)).toBe("انتهى الموعد");
    expect(remainingTimeAr(inHours(-500), now)).toBe("انتهى الموعد");
  });

  it("survives the values the API actually sends when unset", () => {
    for (const bad of [null, undefined, "", "not-a-date", "0001-01-01T00:00:00"]) {
      const out = remainingTimeAr(bad, now);
      expect(typeof out).toBe("string");
      expect(out.length).toBeGreaterThan(0);
    }
    expect(remainingTimeAr(null, now)).toBe("—");
    expect(remainingTimeAr("not-a-date", now)).toBe("—");
    // .NET's unset DateTime is in the past, so it reads as overdue
    expect(remainingTimeAr("0001-01-01T00:00:00", now)).toBe("انتهى الموعد");
  });
});

describe("dateTimeAr", () => {
  it("renders the due date in Arabic rather than the API's English text", () => {
    const out = dateTimeAr("2026-08-09T12:00:00");
    // no Latin letters (the API's own string carries "PM")
    expect(out).not.toMatch(/[A-Za-z]/);
    expect(out).toContain("٢٠٢٦");
  });

  it("guards the values the API sends when unset", () => {
    expect(dateTimeAr(null)).toBe("—");
    expect(dateTimeAr("")).toBe("—");
    expect(dateTimeAr("0001-01-01T00:00:00")).toBe("—");
    expect(dateTimeAr("not-a-date")).toBe("—");
  });
});

describe("displayDate", () => {
  it("hides .NET's unset DateTime", () => {
    expect(displayDate("0001-01-01")).toBe("—");
    expect(displayDate("0001-01-01T00:00:00")).toBe("—");
    expect(displayDate("")).toBe("—");
    expect(displayDate(null)).toBe("—");
    expect(displayDate("2026-08-09")).toBe("2026-08-09");
  });
});

describe("displayDay", () => {
  it("accepts both forms the API sends", () => {
    expect(displayDay("Mo")).toBe("اث");
    expect(displayDay("Monday")).toBe("اث");
    expect(displayDay("Su")).toBe("أح");
    // anything unrecognised passes through rather than rendering blank
    expect(displayDay("???")).toBe("???");
  });
});

describe("maskEmail", () => {
  it("keeps the domain and hides the local part", () => {
    expect(maskEmail("student@smartedu.com")).toBe("stu****@smartedu.com");
    expect(maskEmail("ab@x.com")).toBe("ab***@x.com");
    expect(maskEmail("not-an-email")).toBe("not-an-email");
  });
});
