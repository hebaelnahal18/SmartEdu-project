import { useEntered } from "@/components/motion/useEntered";
import { cn } from "@/lib/utils";

/**
 * A dashboard band whose direct children arrive in sequence.
 *
 * The container holds the flag and the CSS reaches its own children, so a page
 * opts in by wrapping - no card, chart or list has to know anything about
 * motion. That is the whole reason this is a wrapper rather than a prop on
 * every tile.
 *
 * The ladder is 30ms and stops at the sixth child (see `.se-stagger`), which
 * caps the whole sequence at 150ms. A dashboard is a place people come to read
 * a number quickly; a longer cascade would be something to sit through.
 *
 * Mounted once, like every other entrance here: a React Query refetch changes
 * the numbers inside these cards without replaying their arrival.
 */
export function StaggerIn({
  children,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  className?: string;
  /** The element to render - a `section` where the band is a real section. */
  as?: "div" | "section" | "ul";
}) {
  const entered = useEntered();

  return (
    <Tag
      data-entered={entered ? "true" : "false"}
      className={cn("se-stagger", className)}
    >
      {children}
    </Tag>
  );
}
