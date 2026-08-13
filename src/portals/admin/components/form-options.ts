import type { SchoolClass } from "@/api/types/models";

/**
 * Shared bits for the admin creation forms.
 *
 * `NONE` is the sentinel a `Select` uses for "no choice". Radix treats `""` as
 * *unset* and refuses it as an item value, so an optional select needs a real
 * string to mean "none" - and it must never be mistaken for an id, which is
 * why it is a word rather than `"0"` or `"-1"`.
 */
export const NONE = "none";

/**
 * A class, as the school names it.
 *
 * `SchoolClass` is grade + section + year and no display name, so the label is
 * composed here rather than in each form. Any part may be absent, so the label
 * is whatever the record actually carries and falls back to the id.
 */
export function classLabel(room: SchoolClass): string {
  const parts = [room.gradeLevel, room.section].filter(
    (part): part is string => Boolean(part && part.trim()),
  );
  return parts.length > 0 ? parts.join(" - ") : `#${room.id}`;
}
