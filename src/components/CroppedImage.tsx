import { cn } from "@/lib/utils";

/**
 * A Figma image node: a fixed box that is a **window** onto a larger export,
 * with the source scaled and offset inside it exactly as the frame crops it.
 *
 * Almost every picture in this file is drawn that way - the artwork is one
 * large render and each node shows a different part of it. Fitting the whole
 * export into the box instead renders a different picture.
 *
 * The box must carry its own aspect ratio (a width plus `aspectRatio`, never
 * two independent percentages) so the crop cannot be squashed as it scales.
 */
export function CroppedImage({
  src,
  alt = "",
  box,
  crop,
  flipX,
  className,
}: {
  src: string | undefined;
  alt?: string;
  /** The window: position and size, in whatever units the caller is using. */
  box: React.CSSProperties;
  /** Figma's own transform for the source inside that window. */
  crop: { w: string; h: string; left: string; top: string };
  /**
   * Mirrors the export back to the orientation the node renders at. Figma
   * applies a flip to some image nodes and leaves it out of the CSS it hands
   * over, so it has to be passed in.
   */
  flipX?: boolean;
  className?: string;
}) {
  const style: React.CSSProperties = flipX
    ? {
        width: crop.w,
        height: crop.h,
        top: crop.top,
        // Mirroring about the image's own centre moves the offset: the source
        // spans `left .. left + w`, and reflecting that span across the
        // window's centre starts it at `100 - (left + w)`.
        left: `${100 - (Number.parseFloat(crop.left) + Number.parseFloat(crop.w))}%`,
        scale: "-1 1",
      }
    : { width: crop.w, height: crop.h, left: crop.left, top: crop.top };

  return (
    <div
      className={cn("absolute overflow-hidden", className)}
      style={box}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {/* `decoding="async"` only: these windows are sized by their box, so
          there is no layout shift to guard against, and `loading="lazy"` is
          wrong here - most crops sit above the fold on the artboard and
          deferring them would delay the largest paint rather than help it. */}
      <img
        src={src}
        alt=""
        decoding="async"
        className="pointer-events-none absolute max-w-none select-none"
        style={style}
      />
    </div>
  );
}
