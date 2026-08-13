import { cn } from "@/lib/utils";

/**
 * A loading placeholder.
 *
 * Deliberately has no size of its own: the caller gives it the exact box the
 * real content will occupy, which is what stops the layout jumping when the
 * data lands. `aria-hidden` because the surrounding region already announces
 * itself as busy - a screen reader should hear "جارٍ التحميل" once, not once
 * per grey rectangle.
 */
export function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn("bg-muted animate-pulse rounded-sm", className)}
      {...props}
    />
  );
}
