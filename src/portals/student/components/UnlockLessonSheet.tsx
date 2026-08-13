import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/**
 * Opening a locked lesson early (`2387:1236`).
 *
 * A 392-tall sheet on the bottom edge: `#c5daff`, 50 radius on the top corners
 * only, a 30px title, then a filled action and an outlined one, both 72 tall on
 * a 30 radius and both the full 1341 width of the column.
 *
 * It carries `se-scale` so the artboard unit follows it: the sheet is portalled
 * to the body, outside the page's own stage, and without it every measurement
 * here would fall back to nothing. `se-scale` and not `se-stage` - the stage
 * also sets `position: relative`, which beat the `fixed` utility and dropped
 * the sheet into the document flow, where it pushed the tab bar up the screen
 * instead of covering it.
 *
 * **Sizes come from `.se-sheet`, not from `u()`.** Written in artboard units
 * the sheet was legible at tablet width and collapsed on a phone - `--u` is
 * `100cqw / 1440`, so at 375 the 30px title rendered at 7.8px and the 72-tall
 * actions at 18.8 with 6.3px labels. `student-frames.css` publishes each metric
 * as a custom property with a real value below the artboard breakpoint; this
 * component reads them and sets no size of its own.
 */
export function UnlockLessonSheet({
  lesson,
  title = "الغاء قفل الدرس التالي !",
  confirmLabel = "الغاء القفل",
  open,
  onOpenChange,
  onConfirm,
  returnFocusTo,
}: {
  /** Named for screen-reader users; the frame's title does not name it. */
  lesson: string;
  /**
   * The sheet's heading.
   *
   * Defaults to the frame's own string. Overridden where the sheet is not
   * offering an unlock - see `confirmLabel`.
   */
  title?: string;
  /**
   * The primary action's label.
   *
   * The frame writes "الغاء القفل", and the caller overrides it when the action
   * it wires up is not an unlock - the API exposes no endpoint that unlocks a
   * lesson, so a button carrying that word would name something the app cannot
   * do. Geometry and type are unchanged either way.
   */
  confirmLabel?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* The stage sits on the panel and the padding on the layer inside it:
          container query units resolve against a container's **content** box,
          so padding on the element carrying `se-stage` would shrink the unit
          and quietly scale the whole sheet down. */}
      <DialogContent
        placement="sheet"
        showClose={false}
        returnFocusTo={returnFocusTo}
        className="se-scale rounded-none border-0 bg-transparent p-0 shadow-none"
      >
        <div
          className="se-sheet flex flex-col items-center bg-[#c5daff]"
          style={{
            gap: "var(--se-sheet-gap)",
            borderTopLeftRadius: "var(--se-sheet-radius)",
            borderTopRightRadius: "var(--se-sheet-radius)",
            paddingTop: "var(--se-sheet-pad-top)",
            paddingBottom: "var(--se-sheet-pad-bottom)",
            paddingInline: "var(--se-sheet-pad-inline)",
          }}
        >
          {/* Wraps rather than running off the edge: the frame's title is one
              unwrapped line at artboard width, and at phone width it is not. */}
          <DialogTitle
            className="text-center font-semibold text-balance text-black"
            style={{
              fontSize: "var(--se-sheet-title)",
              lineHeight: "var(--se-sheet-title-leading)",
            }}
          >
            {title}
            <span className="sr-only"> - {lesson}</span>
          </DialogTitle>

          <div
            className="flex w-full flex-col"
            style={{ gap: "var(--se-sheet-action-gap)" }}
          >
            <button
              type="button"
              onClick={onConfirm}
              className="focus-visible:ring-ring w-full bg-[#1684ff] font-medium text-white outline-none focus-visible:ring-2"
              style={{
                height: "var(--se-sheet-action-height)",
                borderRadius: "var(--se-sheet-action-radius)",
                fontSize: "var(--se-sheet-action-text)",
              }}
            >
              {confirmLabel}
            </button>

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="focus-visible:ring-ring w-full border border-[#1684ff] bg-white font-medium text-black outline-none focus-visible:ring-2"
              style={{
                height: "var(--se-sheet-action-height)",
                borderRadius: "var(--se-sheet-action-radius)",
                fontSize: "var(--se-sheet-action-text)",
              }}
            >
              تراجع
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
