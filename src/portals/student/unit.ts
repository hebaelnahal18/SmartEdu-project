/**
 * One artboard pixel, as a CSS length.
 *
 * Every student frame is drawn on the same 1440-wide artboard, and
 * `styles/student-frames.css` publishes `--u` as one of its pixels: exactly 1px
 * at 1440 and above, and a single uniform fraction of one below that. Writing
 * every size, offset and type scale as `u(n)` is what keeps a coordinate layout
 * from shearing as the stage narrows.
 */
export const u = (px: number) => `calc(var(--u) * ${px})`;
