import { cn } from "@/lib/utils";

/**
 * Filled status pill used across the parent screens: homework state, lesson
 * mode, attendance result.
 *
 * Distinct from StatusBadge, which is a dot plus coloured text. This one is a
 * solid tinted chip, and the design uses both - so they are separate components
 * rather than a variant flag that would make call sites guess which is meant.
 */
export type PillTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "violet"
  | "neutral";

const TONE: Record<PillTone, string> = {
  success: "bg-surface-teal text-success",
  warning: "bg-surface-yellow text-warning",
  danger: "bg-brand-pink-50 text-destructive",
  info: "bg-surface-blue-solid text-brand-blue",
  violet: "bg-surface-violet-solid text-brand-violet",
  neutral: "bg-muted text-muted-foreground",
};

export function TonePill({
  tone = "neutral",
  className,
  children,
}: {
  tone?: PillTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-xs px-2.5 py-1 text-xs font-medium whitespace-nowrap",
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
