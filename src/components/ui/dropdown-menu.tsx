import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

/**
 * Dropdown menu, authored directly against Radix like the popover and the
 * dialog beside it.
 *
 * A menu is not a popover with buttons in it: it needs `role="menu"` /
 * `role="menuitem"`, roving arrow-key focus, type-ahead, `aria-expanded` on the
 * trigger, focus returned to the trigger on close, and - the part that actually
 * bites on a card in an absolutely positioned grid - a panel portalled out of
 * every ancestor `overflow` and flipped when it would leave the viewport.
 * Radix supplies all of that; the styling is ours.
 *
 * `collisionPadding` is set here rather than per call site so no menu in the
 * app can open off the edge of a 320px phone.
 */

const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

function DropdownMenuContent({
  className,
  align = "end",
  sideOffset = 6,
  collisionPadding = 12,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        align={align}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        /* No entrance or exit animation, for the reason spelled out in
         * `popover.tsx`: `animate-in fade-in-0` holds `opacity: 0` until the
         * timeline runs, so in a throttled tab the menu mounts focusable and
         * invisible - and an exit animation that never runs leaves a closed
         * menu on the page. */
        className={cn(
          "bg-card text-foreground border-border shadow-raised z-50 min-w-44 overflow-hidden rounded-md border p-1 outline-none",
          // Never wider than the viewport it collides with.
          "max-w-[min(18rem,calc(100vw-1.5rem))]",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

/**
 * One row.
 *
 * `destructive` colours the label rather than the whole row: these menus are
 * small and a filled red row reads as already-committed.
 */
function DropdownMenuItem({
  className,
  destructive,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  destructive?: boolean;
}) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(
        "flex w-full cursor-pointer items-center gap-2 rounded-sm px-3 py-2.5 text-start text-sm outline-none select-none",
        "focus:bg-muted/60 data-highlighted:bg-muted/60",
        // Radix marks a disabled item with `data-disabled`, and stops it
        // taking focus or firing - so the reason has to be visible instead.
        "data-disabled:pointer-events-none data-disabled:cursor-default data-disabled:opacity-50",
        destructive && "text-destructive",
        className,
      )}
      {...props}
    />
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("bg-border -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

/** A line of explanation under the items - not focusable, not an action. */
function DropdownMenuHint({
  className,
  ...props
}: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="dropdown-menu-hint"
      className={cn(
        "text-muted-foreground px-3 pt-1 pb-2 text-start text-xs leading-snug text-balance",
        className,
      )}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuHint,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
};
