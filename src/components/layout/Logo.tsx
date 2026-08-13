import { cn } from "@/lib/utils";

/**
 * SmartEdu mark: an open book under a graduation cap, drawn as one object.
 *
 * Deliberately not an icon dropped in a coloured tile. It is a bespoke mark,
 * two-tone so it survives on both the navy admin rail and the light teacher
 * and parent rails: the cap takes the portal accent, the book stays teal.
 */
export function Logo({
  className,
  capClassName,
}: {
  className?: string;
  /** Lets the shell tint the cap to the surface it sits on. */
  capClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={cn("size-12", className)}
      role="img"
      aria-label="SmartEdu"
    >
      {/* graduation cap */}
      <path
        d="M24 7 5 15l19 8 19-8-19-8Z"
        className={cn("fill-brand-teal", capClassName)}
      />
      <path
        d="M38 19.5V28c0 1-1.4 2.3-3.9 3.3-2.6 1-6.2 1.7-10.1 1.7s-7.5-.7-10.1-1.7C11.4 30.3 10 29 10 28v-8.5"
        className="stroke-brand-teal"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* open book */}
      <path
        d="M8 33.5c4.8-1.6 9.6-1.6 14.4 0a2 2 0 0 0 3.2 0c4.8-1.6 9.6-1.6 14.4 0V42c-4.8-1.6-9.6-1.6-14.4 0a2 2 0 0 1-3.2 0c-4.8-1.6-9.6-1.6-14.4 0v-8.5Z"
        className="fill-brand-blue"
      />
      <path
        d="M24 34.5V42"
        className="stroke-background"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
