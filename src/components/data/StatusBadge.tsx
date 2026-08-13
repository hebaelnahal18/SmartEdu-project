import { cn } from "@/lib/utils";

/**
 * Status pill with a leading state dot, as drawn in the students and grades
 * tables.
 *
 * The dot is not decoration: colour alone is not an accessible signal, so the
 * label always carries the meaning in text and the dot only reinforces it.
 */
export type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral"
  /** The portal's own accent. `2434:2024` marks a steady subject in it. */
  | "brand";

const TONE: Record<StatusTone, { dot: string; text: string }> = {
  brand: { dot: "bg-brand-pink-600", text: "text-brand-pink-600" },
  success: { dot: "bg-success", text: "text-success" },
  warning: { dot: "bg-warning", text: "text-warning" },
  danger: { dot: "bg-destructive", text: "text-destructive" },
  info: { dot: "bg-info", text: "text-info" },
  neutral: { dot: "bg-muted-foreground", text: "text-muted-foreground" },
};

export function StatusBadge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: StatusTone;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = TONE[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap",
        styles.text,
        className,
      )}
    >
      <span className={cn("size-2 shrink-0 rounded-full", styles.dot)} />
      {children}
    </span>
  );
}
