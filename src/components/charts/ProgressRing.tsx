import { cn } from "@/lib/utils";
import { useEntered } from "@/components/motion/useEntered";
import { formatNumber } from "@/lib/format";

/**
 * Partial-arc ring used for the overall average and attendance figures.
 *
 * Hand-drawn SVG rather than a chart library: it is one arc, and routing it
 * through Recharts would cost a wrapper and an animation frame for no gain.
 *
 * The arc starts at twelve o'clock and sweeps clockwise in both directions -
 * a progress dial is not a text flow, so it is not mirrored in RTL. The figure
 * in the centre is real text, so the value is readable and selectable rather
 * than being conveyed by the arc alone.
 */
export function ProgressRing({
  value,
  max = 100,
  size = 96,
  thickness = 10,
  color = "var(--color-primary)",
  trackColor = "var(--color-muted)",
  label,
  className,
  valueClassName,
}: {
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  color?: string;
  trackColor?: string;
  /** Accessible description, e.g. "المعدل العام". */
  label?: string;
  className?: string;
  /** The figure in the middle. Screens that set it in their own ink pass it. */
  valueClassName?: string;
}) {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, value / max));
  /* The arc sweeps up to its value the first time it appears, the same way
     `ProgressBar` fills - the two read the same figure and should behave the
     same. Mounted once, so a refetch returning the same percentage does not
     re-draw it. */
  const entered = useEntered();

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={
        label ? `${label}: ${formatNumber(value)}%` : `${formatNumber(value)}%`
      }
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={thickness}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (entered ? 1 - pct : 1)}
          style={{
            transition:
              "stroke-dashoffset var(--motion-slow) var(--ease-out)",
          }}
        />
      </svg>

      <span
        className={cn(
          "absolute inset-0 flex items-center justify-center text-base font-bold tabular-nums",
          valueClassName,
        )}
      >
        {formatNumber(value)}%
      </span>
    </div>
  );
}
