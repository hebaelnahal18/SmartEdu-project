import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

/**
 * Metric card carrying a period-over-period delta, from the reports screen.
 *
 * The direction is stated in words as well as by arrow and colour, so the
 * change still reads for anyone who cannot separate the red from the green.
 */
export type TrendTone = "violet" | "teal" | "yellow";

const TONE: Record<TrendTone, { surface: string; tile: string }> = {
  violet: {
    surface: "bg-surface-violet",
    tile: "bg-surface-violet-solid text-brand-violet",
  },
  teal: { surface: "bg-surface-teal", tile: "bg-white/70 text-brand-teal" },
  yellow: { surface: "bg-surface-yellow", tile: "bg-white/70 text-warning" },
};

export function TrendStatCard({
  label,
  value,
  suffix,
  delta,
  periodLabel,
  icon,
  tone,
}: {
  label: string;
  value: number;
  /** e.g. "%" appended to the figure. */
  suffix?: string;
  /** Signed percentage change; negative renders as a decline. */
  delta: number;
  periodLabel: string;
  icon: IconName;
  tone: TrendTone;
}) {

  const styles = TONE[tone];
  const isUp = delta >= 0;

  return (
    <article className={cn("flex flex-col gap-3 rounded-md p-5", styles.surface)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-foreground text-base font-medium">{label}</p>
          <p className="text-foreground mt-2 text-2xl font-bold tabular-nums">
            {formatNumber(value)}
            {suffix}
          </p>
        </div>

        <span
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-sm",
            styles.tile,
          )}
        >
          <Icon name={icon} size={24} />
        </span>
      </div>

      <p className="flex items-center gap-1.5 text-sm">
        <span
          className={cn(
            "inline-flex items-center gap-1 font-semibold tabular-nums",
            isUp ? "text-success" : "text-destructive",
          )}
        >
          <Icon name={isUp ? "arrowUp" : "arrowDown"} size={14} />
          {formatNumber(Math.abs(delta))}%
          <span className="sr-only">{isUp ? "ارتفاع" : "انخفاض"}</span>
        </span>
        <span className="text-muted-foreground">{periodLabel}</span>
      </p>
    </article>
  );
}
