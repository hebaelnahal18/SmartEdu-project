import { Link } from "react-router-dom";
import { StudentStage } from "@/portals/student/components/StudentStage";
import { StudentLogo } from "@/portals/student/components/StudentChrome";
import { Icon } from "@/components/icons";
import { u } from "@/portals/student/unit";
import { cn } from "@/lib/utils";

/**
 * The chrome every activity frame shares.
 *
 * `2070:1468` (رتب الجملة), `2082:744` (اختر الجملة المناسبة) and `1913:1271`
 * (اكمل حرف المد) are the same screen with different content in the middle, so
 * this holds the parts they have in common and each step renders its own body
 * at the frame's own coordinates:
 *
 * - the mark at 97/29, 85 square
 * - three hearts at 1185/56, 34.18 wide on a 60.24 pitch
 * - the prompt banner at 158/166, 1124 x 171
 * - the answer panel at 0/722, 1440 x 302, with its action at 100/904
 *
 * **The frames draw two states at once.** Every one of them shows the answer
 * tiles *and* the "أحسنت صنعا" panel on top of them, which cannot both be true:
 * the tiles are the screen before it is answered and the panel is the screen
 * after. They are rendered as the two states they are - tiles until the step is
 * answered, the panel over them once it is - which is why the panel is the only
 * thing carrying the action.
 *
 * Below `md` the artboard would scale 30px type down to about 8px, so the same
 * parts reflow into a column; the frame's `left`/`top` simply stop resolving
 * once nothing is positioned.
 */

const HEART_PITCH = 60.24;

/**
 * The lowest a step's body may reach inside the content region.
 *
 * The frames stack their answer rows at 757 and 863 - which runs the second one
 * to 944, past where the action sits, and a third would run off the artboard
 * entirely. So step bodies stack *upward* from here instead of downward from
 * the frame's first row, which keeps the frame's row size and x while making
 * room for the three- and four-option questions the frames do not happen to
 * draw.
 */
export const BODY_BOTTOM = 860;

export interface ActivityFeedback {
  correct: boolean;
  title: string;
  /** The corrected answer, as the frames show under the heading. */
  detail?: string;
}

export function ActivityShell({
  prompt,
  hearts,
  totalHearts = 3,
  step,
  stepCount,
  closeTo,
  feedback,
  actionLabel,
  actionDisabled = false,
  onAction,
  children,
}: {
  /** The blue banner's line. Absent on teaching steps, which have no question. */
  prompt?: string;
  hearts: number;
  totalHearts?: number;
  step: number;
  stepCount: number;
  closeTo: string;
  feedback?: ActivityFeedback | null;
  actionLabel: string;
  actionDisabled?: boolean;
  onAction: () => void;
  children: React.ReactNode;
}) {
  return (
    <StudentStage stageClassName="flex min-h-svh flex-col bg-white">
      {/* The content region. `flex-1` so it absorbs whatever height is left
          over, which is what pins the action below it; the min-height is the
          artboard down to `BODY_BOTTOM` rather than its full 1024, because the
          action is no longer inside it. */}
      <div className="relative flex w-full flex-1 flex-col md:block md:min-h-[calc(var(--u)*880)]">
        {/* Header: the mark leads, the hearts close the row. */}
        <div className="flex items-center justify-between px-4 pt-4 md:contents">
          {/* Offsets in classes, not an inline `left`/`top`.
              `StudentLogo` carries `relative` in its own base class, so an
              inline offset applies at *every* width - not just where this is
              `md:absolute`. On a 320 phone that pushed the mark 22px toward the
              edge and 6px past it, which was the one thing overflowing the
              page. */}
          <StudentLogo
            className="size-11 md:absolute md:top-[calc(var(--u)*29)] md:left-[calc(var(--u)*97)] md:size-[calc(var(--u)*85)]"
            label="SmartEdu"
          />

          <div className="flex items-center gap-3 md:contents">
          <div
            className="flex items-center gap-1.5 md:absolute md:gap-0"
            style={{ left: u(1185), top: u(56) }}
            role="img"
            aria-label={`${hearts} من ${totalHearts} محاولات متبقية`}
          >
            {Array.from({ length: totalHearts }).map((_, i) => (
              <span
                key={i}
                aria-hidden
                className={cn(
                  "block shrink-0 transition-opacity md:absolute",
                  i < hearts ? "text-destructive" : "text-destructive/25",
                )}
                style={{ left: u(i * HEART_PITCH) }}
              >
                <Icon
                  name="heart"
                  className="size-6 md:size-[calc(var(--u)*34.18)]"
                />
              </span>
            ))}
          </div>

          {/* Leaving mid-lesson. The frames draw no exit, and a full-screen
              flow with no way out is a trap - so it takes the one corner the
              frames leave empty.

              A flex child of the header on a phone rather than an absolutely
              placed one: `end-4` resolves to the *left* edge under RTL, which
              is exactly where the hearts sit, so an absolute control landed on
              top of them. At frame size it goes to its own corner. */}
          <Link
            to={closeTo}
            aria-label="إغلاق الدرس"
            className="focus-visible:ring-ring grid size-11 shrink-0 place-items-center rounded-full text-black/40 transition-colors hover:text-black focus-visible:ring-2 outline-none md:absolute md:size-[calc(var(--u)*44)]"
            style={{ left: u(97), top: u(130) }}
          >
            <Icon
              name="close"
              className="size-[22px] md:size-[calc(var(--u)*26)]"
            />
          </Link>
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          {`الخطوة ${step} من ${stepCount}`}
        </p>

        {/* The prompt banner. */}
        {prompt ? (
          <div
            className="mx-4 mt-4 flex items-center justify-center rounded-[16px] bg-[#1684ff] px-4 py-5 md:absolute md:mx-0 md:mt-0 md:min-h-[calc(var(--u)*171)] md:w-[calc(var(--u)*1124)] md:rounded-[calc(var(--u)*20)] md:px-[calc(var(--u)*40)] md:py-0"
            style={{ left: u(158), top: u(166) }}
          >
            <h1 className="text-center font-semibold text-balance text-white max-md:text-[16px] md:text-[length:calc(var(--u)*30)] md:leading-[calc(var(--u)*45)]">
              {prompt}
            </h1>
          </div>
        ) : null}

        {children}
      </div>

      {/* The action, and the answer panel that carries it.
          Pinned to the bottom of the screen rather than to the frame's own
          y=904. The frame is a fixed 1024-tall artboard, so an absolute 904 is
          only the bottom of the screen when the window happens to be that
          height - on anything taller the action floated in the middle with a
          band of empty white beneath it, and on a step with few answers it sat
          directly under the last one.

          `mt-auto` puts it at the bottom when the step is short, and
          `sticky bottom-0` keeps it there when the step is long enough to
          scroll. The content region above is `flex-1`, which is what gives
          `mt-auto` something to push against. */}
      <div className="sticky bottom-0 z-10 mt-auto w-full bg-white">
        {feedback ? (
          <div
            className="rounded-t-[20px] bg-[#c5daff] px-4 pt-4 pb-4 md:rounded-t-[calc(var(--u)*20)] md:px-[calc(var(--u)*100)] md:pt-[calc(var(--u)*30)] md:pb-[calc(var(--u)*30)]"
            role="status"
          >
            {/* Laid out in flow rather than at the panel's four coordinates:
                the panel is no longer a fixed 302-tall box at a known y, so
                there is nothing for those offsets to be measured from.

                `start`, not `end`. Under RTL the *end* is the left edge, so
                `justify-end` and `text-end` pushed the whole block to the left
                - the opposite of the frame, which puts the mark at 1290 and
                ends the heading at 1259, both hard against the right. The disc
                leads in DOM order because in RTL the first child is the
                rightmost one, which is where the frame draws it. */}
            <div className="flex items-center justify-start gap-2 md:gap-[calc(var(--u)*16)]">
              <span
                className={cn(
                  "grid shrink-0 place-items-center rounded-full text-white max-md:size-7 md:size-[calc(var(--u)*50)]",
                  feedback.correct ? "bg-[#1dbf90]" : "bg-destructive",
                )}
                aria-hidden
              >
                <Icon
                  name={feedback.correct ? "success" : "close"}
                  className="size-4 md:size-[calc(var(--u)*30)]"
                />
              </span>

              <p className="text-start font-bold text-black max-md:text-[15px] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*45)]">
                {feedback.title}
              </p>
            </div>

            {feedback.detail ? (
              /* Wraps rather than running off: a correction can be a whole
                 sentence, and the frame's own line is already 468 wide.

                 Deliberately no `dir="auto"`. A correction like
                 "Grand تعني الجيل الأعلى" opens with a Latin word, and `auto`
                 takes the first strong character - so it would resolve the
                 whole paragraph to LTR and align it left again, which is the
                 thing being fixed. The panel is Arabic UI: the block stays RTL
                 and the bidi algorithm still places the Latin runs correctly
                 inside it. */
              <p className="mt-1 text-start text-black/70 max-md:text-[13px] md:mt-[calc(var(--u)*8)] md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*32)]">
                {feedback.detail}
              </p>
            ) : null}

            <div className="mt-3 md:mt-[calc(var(--u)*24)]">
              <ActionButton
                label={actionLabel}
                disabled={actionDisabled}
                onClick={onAction}
              />
            </div>
          </div>
        ) : (
          <div className="px-4 pb-4 md:px-[calc(var(--u)*100)] md:pb-[calc(var(--u)*30)]">
            <ActionButton
              label={actionLabel}
              disabled={actionDisabled}
              onClick={onAction}
            />
          </div>
        )}
      </div>
    </StudentStage>
  );
}

/** The frame's own action: 1240 x 70 on a 20 radius, full width of its column. */
function ActionButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      /* `min-h` rather than a fixed height: a long label wraps to two lines on a
         narrow phone, and a fixed height would clip the second one. */
      className="focus-visible:ring-ring flex w-full items-center justify-center rounded-[16px] bg-[#1684ff] px-4 text-center font-bold text-white transition-opacity outline-none focus-visible:ring-2 disabled:opacity-40 max-md:min-h-12 max-md:py-3 max-md:text-[15px] md:min-h-[calc(var(--u)*70)] md:rounded-[calc(var(--u)*20)] md:px-[calc(var(--u)*24)] md:text-[length:calc(var(--u)*30)] md:leading-[calc(var(--u)*40)]"
    >
      {label}
    </button>
  );
}

/**
 * The light panel the ordering and gap-fill steps build their answer in
 * (`158/362`, 1124 x 264).
 */
export function AnswerPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-4 mt-3 flex items-center justify-center rounded-[16px] bg-[#c5daff] p-4 max-md:min-h-28 md:absolute md:mx-0 md:mt-0 md:min-h-[calc(var(--u)*264)] md:w-[calc(var(--u)*1124)] md:rounded-[calc(var(--u)*20)] md:p-[calc(var(--u)*30)]",
        className,
      )}
      style={{ left: u(158), top: u(362) }}
    >
      {children}
    </div>
  );
}

/**
 * A word or letter tile.
 *
 * The frames draw these 81 tall on a 20 radius, white with a blue hairline, and
 * turn the border green when the tile is the one chosen.
 */
export function Tile({
  children,
  onClick,
  state = "idle",
  disabled,
  className,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  state?: "idle" | "chosen" | "correct" | "wrong";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "focus-visible:ring-ring shrink-0 rounded-[12px] border-2 bg-white text-black transition-colors outline-none focus-visible:ring-2 disabled:cursor-default max-md:px-3 max-md:py-2 max-md:text-[14px] md:rounded-[calc(var(--u)*20)] md:px-[calc(var(--u)*24)] md:py-[calc(var(--u)*14)] md:text-[length:calc(var(--u)*28)] md:leading-[calc(var(--u)*40)]",
        state === "idle" && "border-[#1684ff]/40 hover:border-[#1684ff]",
        state === "chosen" && "border-[#1684ff] bg-[#1684ff]/10",
        state === "correct" && "border-[#1dbf90] bg-[#1dbf90]/10",
        state === "wrong" && "border-destructive bg-destructive/10",
        className,
      )}
    >
      {children}
    </button>
  );
}
