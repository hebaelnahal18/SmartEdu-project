/**
 * Number formatting.
 *
 * The Figma file is not consistent about numerals: the admin and parent screens
 * use Western digits (1,245 / 90.5%) while the teacher and student screens use
 * Arabic-Indic (٢٨ طالب / ٨٠٪). Rather than let the choice fall out of whatever
 * locale string a component happens to pass, the numeral system stays explicit
 * here and is selected per portal.
 *
 * The locale underneath it is always `ar-EG`, which is what the API's own
 * pre-formatted Arabic strings follow - so figures rebuilt on the client match
 * the ones it sends rather than sitting in two different Arabic conventions.
 * `-u-nu-latn` keeps those Arabic locale rules while rendering Latin digits.
 */
export type Numerals = "latin" | "arabic";

/** BCP 47 tag for every `Intl` formatter in the app. */
export const INTL_LOCALE = "ar-EG";

function numberLocale(numerals: Numerals): string {
  return numerals === "arabic" ? INTL_LOCALE : `${INTL_LOCALE}-u-nu-latn`;
}

/**
 * A figure the API did not send.
 *
 * The same glyph `displayDate` and `dateAr` use for an absent date, so a
 * missing value reads the same way whatever its type.
 */
const ABSENT = "—";

export function formatNumber(
  value: number,
  numerals: Numerals = "latin",
  options?: Intl.NumberFormatOptions,
) {
  /* `Intl.NumberFormat` happily formats `NaN`, and in `ar-EG` it renders as the
     Arabic words "ليس رقمًا" - which then appear on screen as though they were
     content. A chapter heading read "الوحدة ليس رقمًا" for exactly this reason:
     the field behind it was absent and every guard downstream was typed
     `number`, so nothing caught it. Absent is absent, at the one place every
     figure in the product passes through. */
  if (!Number.isFinite(value)) return ABSENT;
  return new Intl.NumberFormat(numberLocale(numerals), options).format(value);
}
