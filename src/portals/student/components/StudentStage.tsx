import { cn } from "@/lib/utils";

/**
 * The one container every student page renders inside.
 *
 * The portal is drawn as a 1440x1024 tablet screen, so that is what it stays:
 * `.se-stage` caps at the tablet width and centres, and `.se-portal` holds the
 * surround. A desktop window shows the tablet, it does not stretch it.
 *
 * No page sets its own width. Pages inside the tab shell get this through
 * `StudentShell`; the full-screen flows - the vocabulary card, the quiz, the
 * completion screens - render it directly, and the bottom sheets carry
 * `se-stage` themselves so they line up with it after being portalled out.
 *
 * The single container is also what makes `--u` well defined: it is declared on
 * `.se-stage`, so every `u(n)` in the portal resolves against the same box.
 */
export function StudentStage({
  children,
  className,
  stageClassName,
}: {
  children: React.ReactNode;
  /** Surround, for a page that needs a different backdrop. */
  className?: string;
  stageClassName?: string;
}) {
  return (
    <div data-portal="student" className={cn("se-portal", className)}>
      <div className={cn("se-stage", stageClassName)}>{children}</div>
    </div>
  );
}
