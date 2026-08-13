import {
  Bar,
  CartesianGrid,
  Cell,
  LabelList,
  BarChart as RechartsBarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

export interface BarDatum {
  label: string;
  value: number;
  /** Per-bar colour; the file gives each subject its own hue. */
  color?: string;
}

/**
 * Subject-performance bars from the admin reports and parent dashboard screens.
 *
 * Each bar carries its value as a label above it, so the figures are readable
 * without a tooltip - and, since every bar is a different colour in the design,
 * that label is what actually conveys the data rather than the hue.
 *
 * See TrendChart for why `axisDirection` defaults to "ltr".
 */
export function BarChart({
  data,
  height = 260,
  formatValue = (v: number) => `${v}%`,
  axisDirection = "ltr",
  maxValue = 100,
}: {
  data: BarDatum[];
  height?: number;
  formatValue?: (value: number) => string;
  axisDirection?: "ltr" | "rtl";
  maxValue?: number;
}) {
  const isRtl = axisDirection === "rtl";

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsBarChart
          data={data}
          margin={{ top: 24, right: 8, bottom: 4, left: 8 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--color-border)"
            strokeDasharray="4 4"
          />
          {/* Tick size is 12 on both axes, matching `TrendChart`. The X axis
              was 11 - the same role reading a size smaller, and the only
              off-scale type in the app. */}
          <XAxis
            dataKey="label"
            reversed={isRtl}
            tickLine={false}
            axisLine={false}
            interval={0}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
          />
          <YAxis
            orientation={isRtl ? "right" : "left"}
            domain={[0, maxValue]}
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
            tickFormatter={formatValue}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {data.map((d, i) => (
              <Cell
                key={d.label}
                fill={d.color ?? `var(--chart-${(i % 5) + 1})`}
              />
            ))}
            <LabelList
              dataKey="value"
              position="top"
              formatter={(v) => formatValue(Number(v))}
              style={{
                fill: "var(--color-foreground)",
                fontSize: 12,
                fontWeight: 600,
              }}
            />
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  );
}
