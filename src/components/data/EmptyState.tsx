import { cn } from "@/lib/utils";
import { useEntered } from "@/components/motion/useEntered";

/**
 * "There is nothing here."
 *
 * One block for every screen, so an empty list reads the same everywhere.
 *
 * It stays deliberately plain - no illustration, no icon, no call to action.
 * Most of these appear when a filter or a search has excluded everything, where
 * the useful response is to change the filter, not to be sold something. The
 * `action` slot is there for the few cases where there genuinely is a next
 * step.
 *
 * **Scope.** This covers the standalone "nothing matched" block that sits where
 * a list would have been. Two neighbours are deliberately *not* folded in:
 * an empty table needs a `<td colSpan>` to span the columns, and an empty
 * `<ul>` needs an `<li>` to stay valid markup. Forcing one component to emit
 * three different elements would cost more than the duplication saves.
 */
export function EmptyState({
  message,
  action,
  className,
}: {
  message: string;
  /** Optional next step, for the rare empty state that has one. */
  action?: React.ReactNode;
  className?: string;
}) {
  /* Empty states arrive when a filter excludes everything, so they replace
     content that was just there. A short fade keeps that from reading as a
     glitch. */
  const entered = useEntered();

  return (
    <div
      data-entered={entered ? "true" : "false"}
      className={cn(
        "se-enter",
        "text-muted-foreground flex flex-col items-center gap-3 py-16 text-center",
        className,
      )}
    >
      {/* `status` rather than `alert`: an empty result is information, not a
          problem, and it should not interrupt what the user is doing. */}
      <p role="status">{message}</p>
      {action}
    </div>
  );
}
