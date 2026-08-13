/**
 * Tinted tile tones.
 *
 * Eight page files each declared their own version of this map under a
 * different name - `TILE_TONE`, `SUMMARY_TONE`, `CATEGORY_TONE`, `METRIC_TONE`,
 * plain `TONE` - with overlapping and occasionally diverging values. They are
 * all the same idea: a soft surface with a matching ink, used for a small
 * square holding an icon or a figure.
 *
 * Two things kept them from being one map, and both are preserved here rather
 * than flattened, because collapsing either would change screens:
 *
 * 1. **Surface strength.** Blue and violet each have a softer and a stronger
 *    surface in the design tokens, and different screens genuinely use
 *    different ones - the dashboards take the stronger, the lesson lists the
 *    softer. Hence `TILE_TONE` and `TILE_TONE_SOLID`.
 * 2. **Colour names versus outcome names.** Admin data says `violet`; parent
 *    data says `success`. Both are legitimate - one is describing a category,
 *    the other a state - so `STATUS_TONE` maps outcomes onto the same classes
 *    instead of forcing every fixture to speak in colours.
 */

/** Soft surfaces. The default. */
export const TILE_TONE = {
  blue: "bg-surface-blue text-brand-blue",
  violet: "bg-surface-violet text-brand-violet",
  teal: "bg-surface-teal text-brand-teal",
  yellow: "bg-surface-yellow text-warning",
  pink: "bg-brand-pink-50 text-brand-pink",
  neutral: "bg-muted text-muted-foreground",
} as const;

/**
 * Stronger surfaces, for tiles that sit on a card rather than on the page.
 * Only blue and violet have a distinct stronger tint; the rest are the same.
 */
export const TILE_TONE_SOLID = {
  ...TILE_TONE,
  blue: "bg-surface-blue-solid text-brand-blue",
  violet: "bg-surface-violet-solid text-brand-violet",
} as const;

/**
 * The same tiles, keyed by outcome rather than colour.
 *
 * `danger` is deliberately not `pink`: it borrows the pink surface but takes
 * the destructive ink, so a failure never reads as a decorative category.
 */
export const STATUS_TONE = {
  success: TILE_TONE.teal,
  info: TILE_TONE_SOLID.blue,
  warning: TILE_TONE.yellow,
  danger: "bg-brand-pink-50 text-destructive",
  neutral: TILE_TONE.neutral,
} as const;

