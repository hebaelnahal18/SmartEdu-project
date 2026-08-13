import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * The shell every "verify, then change something" dialog in this file shares:
 * a mark, a title, a line of guidance, one control, and a single action.
 *
 * It renders **one** step and does not own which step that is. The caller keeps
 * the index, because the caller is also holding the values each step collects.
 *
 * Geometry is the auth frames' own (`2414:2742` and its siblings): a 578px card
 * holding a 508px column, a 72px mark, 32px between blocks, and title/description
 * line boxes of 68 and 30. That matches the sign-in form's column exactly, which
 * is what keeps the dialog and the page behind it looking like one design.
 *
 * Used by the student username and password flows (`2265:7538`…`2265:7653`) and
 * the per-role auth reset flows (`2414:2742`…), which are the same three steps
 * drawn five times.
 */
export function StepFlowDialog({
  open,
  onOpenChange,
  icon = "lock",
  portal,
  title,
  description,
  cta,
  ctaClass = "bg-primary",
  canContinue,
  onContinue,
  busy = false,
  error,
  onBack,
  aside,
  children,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  icon?: IconName;
  /**
   * Portal whose accent this dialog should take.
   *
   * Radix renders dialog content into `document.body`, so it sits **outside**
   * whatever `data-portal` the calling shell set and would otherwise fall back
   * to the root tokens. The five reset flows differ only by accent, so this is
   * the whole of their per-role theming.
   */
  portal?: string;
  title: string;
  description: React.ReactNode;
  cta: string;
  /** Fill for the action, so each frame keeps its own. */
  ctaClass?: string;
  /** Gates the action, so a half-filled step cannot be submitted. */
  canContinue: boolean;
  onContinue: () => void;
  /**
   * A request is in flight for this step.
   *
   * These steps each call an endpoint, so the action has to say so and refuse a
   * second submit - otherwise a slow reply reads as a dead button and gets
   * clicked again.
   */
  busy?: boolean;
  /** Failure text for this step, shown under the control. */
  error?: string | null;
  /** Omitted on the first step, where there is nothing to go back to. */
  onBack?: () => void;
  /** Optional line under the control, such as "resend the code". */
  aside?: React.ReactNode;
  children: React.ReactNode;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showClose={false}
        returnFocusTo={returnFocusTo}
        data-portal={portal}
        className="max-w-[578px] rounded-[12px]"
      >
        <form
          className="relative flex flex-col items-center gap-8 p-[30px] text-center"
          onSubmit={(event) => {
            event.preventDefault();
            if (canContinue && !busy) onContinue();
          }}
        >
          {/* Back/dismiss leads at the inline-start edge - the right, in Arabic
              - which is where the frames put it. `arrowStart` is the glyph that
              points at that edge in both directions; the frames draw a full
              arrow, not a chevron. */}
          <button
            type="button"
            onClick={() => (onBack ? onBack() : onOpenChange(false))}
            className="hover:bg-muted absolute top-[31px] start-[12px] rounded-xs p-1 transition-colors focus-visible:ring-2 focus-visible:ring-ring outline-none"
          >
            <Icon
              name="arrowStart"
              size={24}
              label={onBack ? "الخطوة السابقة" : "إغلاق"}
            />
          </button>

          <span className="text-primary">
            <Icon name={icon} size={72} variant="Bold" />
          </span>

          <div className="flex w-full flex-col">
            <DialogTitle className="text-[26px] leading-[68px] font-semibold text-[#4b4b4b] lg:text-[32px]">
              {title}
            </DialogTitle>
            <DialogDescription className="text-[16px] leading-[30px] text-[#4b4b4b] lg:text-[20px]">
              {description}
            </DialogDescription>
          </div>

          <div className="w-full text-start">{children}</div>

          {aside}

          {/* Failure sits between the control and the action, where the eye
              lands next after a submit that did not move the step on. */}
          {error ? (
            <p role="alert" className="text-destructive w-full text-sm">
              {error}
            </p>
          ) : null}

          {/* `2414:2480`: 64px tall, 12px radius, 20px bold, white on the
              frame's own fill. */}
          <button
            type="submit"
            disabled={!canContinue || busy}
            className={cn(
              "h-16 w-full rounded-[12px] text-[20px] font-bold text-white transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 outline-none",
              ctaClass,
            )}
            aria-busy={busy}
          >
            {busy ? "جارٍ المعالجة…" : cta}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
