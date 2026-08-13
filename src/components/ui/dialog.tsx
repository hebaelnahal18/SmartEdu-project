import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useEntered } from "@/components/motion/useEntered";

/**
 * Dialog, authored directly against Radix rather than pulled from the shadcn
 * registry - its generator wanted to overwrite the art-directed button.
 *
 * Radix supplies the parts that are genuinely hard: focus trapping, restoring
 * focus on close, escape handling, scroll locking and the aria wiring. The
 * styling is ours.
 */

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  const entered = useEntered();
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      data-entered={entered ? "true" : "false"}
      className={cn("fixed inset-0 z-50 bg-black/40", className)}
      {...props}
    />
  );
}

/**
 * Where the dialog sits.
 *
 * `center` is the desktop default. `sheet` anchors to the bottom edge and runs
 * full width, which is how every dialog in the student portal is drawn - that
 * portal is shaped like a mobile app, so a centred modal would be the odd one
 * out there rather than the norm.
 *
 * `drawer` runs the full height against the inline-**end** edge - the left, in
 * this RTL app, opposite the sidebar. The parent portal's detail panels are
 * drawn that way (`2672:3460`, `2330:1242`): tall, narrow, and standing beside
 * the table they were opened from rather than covering it. It falls back to
 * full width below `sm`, where a 452px panel and the viewport are the same
 * thing.
 */
const PLACEMENT = {
  center: [
    // Centred with `left` + a negative X translate, both physical. The logical
    // `start-1/2` cannot be paired with a translate: CSS `translate` is always
    // physical, so in RTL `start` resolves to `right` and the two compose in
    // opposite directions. That combination had the sign inverted for both
    // directions and pushed every centred dialog off the start edge - at 375 it
    // sat at x -327..16, almost entirely outside the viewport.
    "top-1/2 left-1/2 max-h-[90svh] w-[calc(100%-2rem)] max-w-lg rounded-lg",
    "-translate-x-1/2 -translate-y-1/2",
  ],
  sheet: [
    "inset-x-0 bottom-0 max-h-[85svh] w-full rounded-t-xl",
  ],
  drawer: [
    "inset-y-0 end-0 h-svh w-full max-w-[452px] sm:rounded-s-xl",
  ],
} as const;

function DialogContent({
  className,
  overlayClassName,
  children,
  showClose = true,
  placement = "center",
  returnFocusTo,
  onOpenAutoFocus,
  onCloseAutoFocus,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showClose?: boolean;
  /**
   * Scrim override. The student portal's sheets wash the screen out with a
   * pale `rgba(234,234,234,0.4)` rather than darkening it, so the scrim is not
   * one colour across the app.
   */
  overlayClassName?: string;
  placement?: keyof typeof PLACEMENT;
  /**
   * Element to focus when the dialog closes - normally the control that opened
   * it. Radix restores focus on its own only when the dialog is driven by a
   * DialogTrigger; these dialogs are opened from state, so the caller hands the
   * trigger over and focus returns to where the user actually was.
   */
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {

  const contentRef = React.useRef<HTMLDivElement>(null);

  const entered = useEntered();

  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Content
        ref={contentRef}
        tabIndex={-1}
        data-slot="dialog-content"
        data-entered={entered ? "true" : "false"}
        onOpenAutoFocus={(event) => {
          onOpenAutoFocus?.(event);
          if (event.defaultPrevented) return;
          // Land on the dialog itself rather than whatever control happens to
          // be first in the DOM, so the title is announced and the user starts
          // at the top of the content.
          event.preventDefault();
          contentRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          onCloseAutoFocus?.(event);
          if (event.defaultPrevented) return;
          if (returnFocusTo?.current) {
            event.preventDefault();
            returnFocusTo.current.focus();
          }
        }}
        /* Enter only, and never through `animate-in`.
         *
         * `animate-in fade-in-0` compiles to an animation starting at
         * `opacity: 0` with `animation-fill-mode: both`, so that first frame is
         * applied and *held* until the animation progresses. Wherever it does
         * not run - a backgrounded or throttled tab, a paused compositor - the
         * dialog mounts at full size, correctly positioned, focus-trapped and
         * completely invisible. The exit side mirrors it: Radix keeps the node
         * mounted until the exit animation ends, so one that never runs leaves
         * a dismissed dialog on the page.
         *
         * `data-entered` gives the entrance without that failure mode: the
         * start state is an attribute React removes on mount rather than a
         * frame the compositor has to paint, so the resting state is reached
         * whether or not anything animates (see `useEntered`). There is still
         * no *exit* animation, for the second reason above - Radix would hold
         * a dismissed dialog on screen waiting for one that never ends.
         */
        className={cn(
          "bg-card fixed z-50 flex flex-col overflow-hidden shadow-raised",
          PLACEMENT[placement],
          className,
        )}
        {...props}
      >
        {children}
        {showClose ? (
          <DialogPrimitive.Close
            className="hover:bg-muted absolute top-4 end-4 rounded-xs p-1.5 transition-colors focus-visible:ring-2 focus-visible:ring-ring outline-none"
            aria-label="إغلاق"
          >
            <Icon name="close" size={20} />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1 p-6 pb-4", className)}
      {...props}
    />
  );
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("min-h-0 flex-1 overflow-y-auto px-6", className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-col gap-2 p-6 pt-4", className)}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-xl font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogClose,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
