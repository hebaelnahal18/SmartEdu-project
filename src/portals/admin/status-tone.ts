/**
 * Badge tones for the API's status enums, shared across the admin screens.
 *
 * Shared so a student cannot be badged differently on two screens, and kept in
 * their own module rather than exported from a page, which keeps fast refresh
 * working on the screens that use them.
 */

import { statusKey } from "@/lib/api-format";

/**
 * Risk tone from `riskStatus`; the label is always the API's own text.
 *
 * Matched on substrings of the normalised value, because the API spells the
 * same state `"At Academic Risk"`, `"AtRisk"` and `"Needs Monitoring"`.
 */
export function riskTone(status: string | null | undefined) {
  const key = statusKey(status);
  if (key.includes("risk") || key === "high") return "danger" as const;
  if (key.includes("monitoring") || key === "medium") return "warning" as const;
  return "success" as const;
}

/**
 * Account tone from `status`.
 *
 * The leave check read `"OnLeave"`, but the API sends `"On Leave"`, so a
 * teacher on leave was badged the same neutral grey as an inactive one.
 */
export function accountStatusTone(status: string | null | undefined) {
  const key = statusKey(status);
  if (key === "active") return "success" as const;
  if (key === "onleave") return "warning" as const;
  return "neutral" as const;
}
