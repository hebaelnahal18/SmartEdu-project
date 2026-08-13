import { Popover as PopoverPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * Popover, authored directly against Radix like the dialog beside it.
 *
 * Radix supplies the parts that are genuinely hard and easy to get wrong on a
 * fixed header: portalling the panel out of the header's stacking context so no
 * ancestor `overflow` clips it, positioning it against the trigger, outside
 * click and Escape dismissal, focus movement into the panel and back to the
 * trigger on close, and the `aria-expanded` / `aria-controls` wiring. The
 * styling is ours.
 */

const Popover = PopoverPrimitive.Root;
const PopoverTrigger = PopoverPrimitive.Trigger;
const PopoverAnchor = PopoverPrimitive.Anchor;

function PopoverContent({
  className,
  align = "end",
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        /* Deliberately no entrance animation.
         *
         * `animate-in fade-in-0` compiles to an animation whose first keyframe
         * is `opacity: 0`, with `animation-fill-mode: both`. That start frame is
         * applied and *held* until the animation actually progresses - so
         * wherever the animation does not run, the panel mounts at full size,
         * correctly positioned and focusable, and is simply never visible.
         * Backgrounded and throttled tabs are the common case; a panel the user
         * opened must not depend on a timeline to become visible.
         *
         * The exit animation is left off for the mirror reason: Radix keeps the
         * node mounted until the exit animation ends, so one that never runs
         * leaves a closed panel on the page.
         */
        className={cn(
          "bg-card text-foreground border-border shadow-raised z-50 w-80 rounded-md border outline-none",
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger };
