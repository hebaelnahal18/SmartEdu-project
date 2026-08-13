import { Link } from "react-router-dom";
import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

/**
 * The tinted metric card from the admin dashboard's top row.
 *
 * Each card carries its own pastel surface, which is the one place the product
 * uses colour purely to separate categories, so the tint is a prop rather than
 * a portal token.
 */
export type StatTone = "violet" | "teal" | "yellow" | "blue";

/**
 * `903:26`'s top row, verbatim.
 *
 * Every tint is the same pastel at 40% and every link is its own accent - the
 * four are not one colour with four fills, and the link colour does not repeat
 * the surface. The yellow link is the odd one out, carrying its own 80% alpha.
 */
const TONE: Record<StatTone, { surface: string; tile: string; link: string }> = {
  violet: {
    surface: "bg-[rgba(241,227,255,0.4)]",
    tile: "bg-surface-violet-solid text-brand-violet",
    link: "text-[#b659ff]",
  },
  teal: {
    surface: "bg-[rgba(215,245,237,0.4)]",
    tile: "bg-white/70 text-brand-teal",
    link: "text-[#29ca6d]",
  },
  yellow: {
    surface: "bg-[rgba(255,255,211,0.4)]",
    tile: "bg-white/70 text-warning",
    link: "text-[rgba(255,205,43,0.8)]",
  },
  blue: {
    surface: "bg-[rgba(208,232,255,0.4)]",
    tile: "bg-surface-blue-solid text-brand-blue",
    link: "text-[#238bff]",
  },
};

export function StatCard({
  label,
  value,
  unit,
  icon,
  tone,
  to,
  linkLabel,
}: {
  label: string;
  value: string | number;
  /** Small qualifier under the figure, e.g. "طالب/طالبة". */
  unit?: string;
  icon: IconName;
  tone: StatTone;
  to?: string;
  linkLabel?: string;
}) {
  const styles = TONE[tone];

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[10px] p-5",
        styles.surface,
      )}
      /* Inline: the arbitrary-value form of this shadow does not survive the
         underscore-to-space rewrite once it carries an `rgba()`. */
      style={{ boxShadow: "0 4px 10px 0 rgba(0,0,0,0.05)" }}
    >
      {/* Label and figure lead at the inline-start edge with the icon closing
          the row at the far end, matching the file. In RTL that reads
          right-to-left: label, then value, then the mark on the left. */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {/* 16 / 20 / 16 on a 21 line, with the unit in the file's own
              `#555353` rather than the muted token. */}
          <p className="text-foreground text-base leading-[21px] font-medium">
            {label}
          </p>
          {/* Pinned to 20: the project remaps `--text-xl` to 24. */}
          <p className="text-foreground mt-2 text-[20px] leading-[21px] font-bold tabular-nums">
            {typeof value === "number" ? formatNumber(value) : value}
          </p>
          {unit ? (
            <p className="mt-2 text-base leading-[21px] text-[#555353]">
              {unit}
            </p>
          ) : null}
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

      {to ? (
        <Link
          to={to}
          className={cn(
            "mt-auto ms-auto flex items-center gap-1 text-base leading-[21px] font-semibold hover:underline",
            styles.link,
          )}
        >
          {linkLabel ?? "عرض التفاصيل"}
          <Icon name="chevronEnd" size={24} />
        </Link>
      ) : null}
    </article>
  );
}
