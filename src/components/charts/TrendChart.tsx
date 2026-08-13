import type { Key } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  label: string;
  value: number;
}

/**
 * Weekly attendance line from the admin dashboard.
 *
 * `axisDirection` defaults to "ltr" because that is what the Figma draws: every
 * chart in the file (admin attendance, admin reports, parent progress) runs
 * left to right with the value axis on the left, even though the page around it
 * is RTL. That looks like an oversight rather than a decision, so the RTL
 * rendering is one prop away - pass "rtl" to reverse the category axis and move
 * the values to the right. Recharts infers neither on its own.
 */
export function TrendChart({
  data,
  height = 200,
  formatValue = (v: number) => `${v}%`,
  color = "var(--chart-1)",
  axisDirection = "ltr",
  lineType = "monotone",
  dots = "all",
  dotRadius = 3,
  xAxisLine = false,
  axisSpacing,
}: {
  data: TrendPoint[];
  /**
   * A number of pixels, or any CSS length. The student frames size their plot
   * in artboard units and pass `100%` against a box they have sized themselves.
   */
  height?: number | string;
  formatValue?: (value: number) => string;
  color?: string;
  axisDirection?: "ltr" | "rtl";
  /**
   * How the line runs between points. The admin and parent charts are drawn
   * smoothed in the file; `2252:1913` is not - its path is a run of straight
   * segments, and a monotone curve rounds off the peaks it turns on.
   */
  lineType?: "monotone" | "linear";
  /**
   * Which points carry a marker. `2252:1913` marks only the end of the line -
   * the most recent day - rather than every reading.
   */
  dots?: "all" | "none" | "last";
  dotRadius?: number;
  /** `2252:1913` rules its category axis off; the other charts do not. */
  xAxisLine?: boolean;
  /**
   * How much room the axes take, in px.
   *
   * Recharts computes this layout in JS, so unlike the colours and stroke
   * weights it cannot be restated in CSS. The student frame needs a wider
   * value gutter than the default and real air under the category axis - at
   * its own 24-unit type the labels otherwise sit on the rule.
   */
  axisSpacing?: {
    yWidth?: number;
    yTickMargin?: number;
    xHeight?: number;
    xTickMargin?: number;
  };
}) {
  const isRtl = axisDirection === "rtl";
  const lastIndex = data.length - 1;

  /* Recharts wants an element back for every point, so the ones without a
     marker get an empty group rather than `null`. */
  const renderDot = (props: {
    cx?: number;
    cy?: number;
    index?: number;
    key?: Key | null;
  }) => {
    const key = props.key ?? `dot-${props.index}`;
    if (props.index !== lastIndex || props.cx == null || props.cy == null) {
      return <g key={key} />;
    }
    return (
      <circle
        key={key}
        className="se-chart-dot"
        cx={props.cx}
        cy={props.cy}
        r={dotRadius}
        fill={color}
      />
    );
  };

  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 8, bottom: 4, left: 8 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--color-border)"
            strokeDasharray="4 4"
          />
          <XAxis
            dataKey="label"
            reversed={isRtl}
            tickLine={false}
            axisLine={xAxisLine}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
            tickMargin={axisSpacing?.xTickMargin}
            height={axisSpacing?.xHeight}
            interval={0}
          />
          <YAxis
            orientation={isRtl ? "right" : "left"}
            tickLine={false}
            axisLine={false}
            width={axisSpacing?.yWidth ?? 44}
            tickMargin={axisSpacing?.yTickMargin}
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 12 }}
            tickFormatter={formatValue}
          />
          <Tooltip
            cursor={{ stroke: "var(--color-border)" }}
            contentStyle={{
              direction: "rtl",
              borderRadius: 8,
              border: "1px solid var(--color-border)",
              fontSize: 13,
            }}
            formatter={(value) => [formatValue(Number(value)), ""]}
          />
          <Line
            type={lineType}
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            dot={
              dots === "none"
                ? false
                : dots === "all"
                  ? { r: dotRadius, fill: color, strokeWidth: 0 }
                  : renderDot
            }
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
