import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { formatNumber } from "@/lib/format";

export interface DonutSlice {
  label: string;
  value: number;
  /** Any CSS colour; pass a token like `var(--chart-1)`. */
  color: string;
}

/**
 * Class-distribution donut from the admin dashboard: a ring with the total in
 * the middle and a legend listing each slice with its share.
 *
 * The legend is real markup rather than Recharts' own, so it reads correctly in
 * RTL and stays keyboard- and screen-reader-accessible. The chart itself is
 * marked decorative and the same numbers are available as text, so nothing is
 * conveyed by colour alone.
 */
export function DonutChart({
  slices,
  total,
  totalLabel,
}: {
  slices: DonutSlice[];
  total: number;
  totalLabel: string;
}) {
  const sum = slices.reduce((acc, s) => acc + s.value, 0) || 1;

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="relative size-44 shrink-0" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="label"
              innerRadius="66%"
              outerRadius="100%"
              paddingAngle={1}
              stroke="none"
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.label} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-foreground text-xl font-bold tabular-nums">
            {formatNumber(total)}
          </span>
          <span className="text-muted-foreground text-xs">{totalLabel}</span>
        </div>
      </div>

      <ul className="flex min-w-0 flex-col gap-2.5">
        {slices.map((slice) => (
          <li key={slice.label} className="flex items-center gap-3 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: slice.color }}
            />
            <span className="text-muted-foreground w-11 shrink-0 tabular-nums">
              {Math.round((slice.value / sum) * 100)}%
            </span>
            <span className="w-10 shrink-0 font-medium tabular-nums">
              {slice.value}
            </span>
            <span className="truncate">{slice.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
