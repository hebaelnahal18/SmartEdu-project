import type { GuardianDashboard } from "@/api/types/guardian";
import { statusKey } from "@/lib/api-format";

/**
 * Subject performance, translated from the API's `status` into a tone.
 *
 * `/GuardianDashboard/dashboard/{id}` reports `academicProgress[].status` per
 * subject, and the dashboard colours each bar from it.
 *
 * The status is normalised before it is matched - spacing, case and separators
 * stripped, the same treatment `statusLabel` and the homework tabs give the
 * API's other enums - because the live API sends spellings such as
 * `"At Academic Risk"` with spaces. A value arriving as `"AtAcademicRisk"`,
 * `"at_academic_risk"` or `"At Academic Risk"` lands on the same tone, and the
 * advisory line gated on this lookup appears for all three.
 *
 * Colour never comes from the subject, its id, its index or its percentage -
 * only from this status.
 */

export type ProgressTone = "stable" | "risk";

/** The frame's two-tone palette, and the only place these hues are decided. */
export const PROGRESS_TONE_COLOR: Record<ProgressTone, string> = {
  stable: "var(--se-pink-500)", // #ee4c9a
  risk: "var(--se-amber-500)", // #feb827
};

/**
 * Every status value known to mean "this subject needs attention".
 *
 * Swagger declares this response as a bare `200 OK`, so there is no enum to
 * generate from: these are the values the API has actually been observed to
 * send (`At Academic Risk`) plus the ones the dashboard was originally written
 * against (`NeedsAttention`, `Weak`) and the risk vocabulary the student and
 * settings screens use elsewhere in the app (`AtRisk`, `معرض للخطر`), so a
 * backend that standardises on any of them keeps working.
 */
const RISK = new Set([
  "atacademicrisk",
  "academicrisk",
  "atrisk",
  "needsattention",
  "needsmonitoring",
  "weak",
  "معرضللخطر",
  "يحتاجمتابعة",
  "فيخطر",
]);

/**
 * Which tone a status carries.
 *
 * An unrecognised status is **not** treated as risk. Flagging an unknown value
 * red would put a claim about a child's performance on screen that nothing in
 * the payload supports; it falls back to the neutral tone and the legend, which
 * is built from the statuses actually present, simply names it as the API does.
 */
export function progressTone(status: string | null | undefined): ProgressTone {
  return RISK.has(statusKey(status)) ? "risk" : "stable";
}

export function progressColor(status: string | null | undefined): string {
  return PROGRESS_TONE_COLOR[progressTone(status)];
}

type ProgressRow = GuardianDashboard["academicProgress"][number];

/**
 * The legend, built from the data rather than written above it.
 *
 * Each distinct status present gets one entry, labelled with the API's own
 * `statusText`, in first-seen order - so the legend never names a state the
 * child's subjects are not in, and never renames one the API has its own word
 * for.
 */
export function progressLegend(
  rows: readonly ProgressRow[],
): { tone: ProgressTone; color: string; label: string }[] {
  const seen = new Map<string, { tone: ProgressTone; color: string; label: string }>();

  for (const row of rows) {
    const key = statusKey(row?.status);
    if (key === "" || seen.has(key)) continue;
    const tone = progressTone(row.status);
    seen.set(key, {
      tone,
      color: PROGRESS_TONE_COLOR[tone],
      // The API's own words; the machine value only if it sent no text.
      label: (row.statusText ?? "").trim() || row.status || "",
    });
  }

  return [...seen.values()].filter((entry) => entry.label !== "");
}

/** True when any subject is flagged, which is what the advisory line reports. */
export function hasAtRiskSubject(rows: readonly ProgressRow[]): boolean {
  return rows.some((row) => progressTone(row?.status) === "risk");
}
