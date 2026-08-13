import { cn } from "@/lib/utils";
import { useEntered } from "@/components/motion/useEntered";

/**
 * A percentage track.
 *
 * Ten screens each hand-rolled this: a muted rounded track with a coloured fill
 * sized by inline width. They varied only in height, fill colour, and whether
 * anyone had remembered to make it readable.
 *
 * Accessibility is the reason this is a component rather than a snippet. A bar
 * is a picture of a number, so it needs `role="img"` and a label - but several
 * screens already state the percentage in text right beside it, and announcing
 * it twice is worse than not announcing it at all. Passing `label` marks the
 * bar as the thing that carries the value; omitting it marks the bar as
 * decorative and leaves the adjacent text to do the talking.
 */
const SIZE = {
  sm: "h-1.5",
  md: "h-2",
  lg: "h-2.5",
} as const;

export function ProgressBar({
  value,
  label,
  size = "md",
  barClassName = "bg-primary",
  className,
  style,
}: {
  /** 0 to 100. Clamped, so bad data cannot overflow the track. */
  value: number;
  /**
   * Accessible label, e.g. "تقدم الدرس ٧٥٪". Omit only when the value is
   * already in text next to the bar.
   */
  label?: string;
  size?: keyof typeof SIZE;
  /** Fill colour. Screens that colour by state pass their own class. */
  barClassName?: string;
  className?: string;
  /** Placement, for the screens that lay their bars out by coordinate. */
  style?: React.CSSProperties;
}) {
  const pct = Math.max(0, Math.min(100, value));
  /* Grows from zero the first time it appears. `useEntered` mounts once, so a
     refetch that returns the same figure does not re-run the fill. */
  const entered = useEntered();

  return (
    <div
      className={cn(
        "bg-muted overflow-hidden rounded-full",
        SIZE[size],
        className,
      )}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", barClassName)}
        style={{ width: entered ? `${pct}%` : "0%" }}
      />
    </div>
  );
}
