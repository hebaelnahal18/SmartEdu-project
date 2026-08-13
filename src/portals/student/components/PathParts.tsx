import { Link } from "react-router-dom";
import { u } from "@/portals/student/unit";
import { cn } from "@/lib/utils";
import dotsSrc from "@/assets/student/path-dots.svg";
import stage1Ring from "@/assets/student/stage1-ring.svg";
import stage1Inner from "@/assets/student/stage1-inner.svg";
import stage2Ring from "@/assets/student/stage2-ring.svg";
import stage2Inner from "@/assets/student/stage2-inner.svg";
import stage3Ring from "@/assets/student/stage3-ring.svg";
import chatGlyph from "@/assets/student/chat-glyph.svg";

/**
 * Pieces shared by the two path frames (`1913:649`, `1913:937`).
 *
 * Everything here is placed in artboard pixels through `u()`, and horizontally
 * against the artboard's centre line, which is where the frames anchor the
 * path - so the column stays put however wide the stage is.
 */

/* `1913:649` and `1913:937` are both plain white behind the path - there is no
   backdrop to draw. */

/**
 * A tapering run of five grey dots, 25x113 (`1913:651`).
 *
 * `1913:649` places these absolutely against the artboard's centre; `1913:937`
 * stacks them in a flex column, so `top` is optional and the placement follows.
 */
export function PathDots({
  top,
  left = `calc(50% - ${u(12)})`,
}: {
  top?: number;
  /**
   * The frame's own x for this run. Two of `1913:649`'s three sit on the
   * centre line less 12; the one below stage 2 sits 3 further left, at
   * `41.67% + 105`, and that is the frame rather than a rounding slip.
   */
  left?: string;
}) {
  const placement: React.CSSProperties =
    top === undefined
      ? { flexShrink: 0 }
      : { position: "absolute", left, top: u(top) };

  return (
    <img
      src={dotsSrc}
      alt=""
      aria-hidden
      className="block select-none"
      style={{ ...placement, width: u(25), height: u(113) }}
    />
  );
}

/**
 * A numbered stage marker: a green disc with a drop shadow, a white disc, and
 * the stage number on top of it.
 *
 * The three are not one component in the file - stage 1's shadow is offset 3.2
 * and blurred 1.6 where stages 2 and 3 use 4 and 2, and stage 3 carries its
 * white disc inside the ring instead of beside it - so each keeps its own
 * assets.
 */
const STAGES = {
  1: { ring: stage1Ring, inner: stage1Inner, ringW: 86.4, ringOffset: -3.2 },
  2: { ring: stage2Ring, inner: stage2Inner, ringW: 88, ringOffset: -4 },
  3: { ring: stage3Ring, inner: null, ringW: 88, ringOffset: -4 },
} as const;

export function StageMarker({
  stage,
  top,
  centreOffset = 80,
  wideRing = false,
  className,
  style,
}: {
  stage: 1 | 2 | 3;
  top?: number;
  /** Distance of the marker's left edge from the artboard's 41.67% line. */
  centreOffset?: number;
  /**
   * `1913:937` draws its stage 1 with the 88px ring the later stages use, not
   * the 86.4px one `1913:649` gives stage 1. The two frames disagree and both
   * are reproduced.
   */
  wideRing?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const base = STAGES[stage];
  const spec = wideRing
    ? { ...base, ring: stage2Ring, ringW: 88, ringOffset: -4 }
    : base;
  const placement: React.CSSProperties =
    top === undefined
      ? {}
      : { position: "absolute", left: `calc(41.67% + ${u(centreOffset)})`, top: u(top) };

  return (
    <div
      className={cn("relative", className)}
      style={{ ...placement, width: u(80), height: u(80), ...style }}
      role="img"
      aria-label={`المرحلة ${stage}`}
    >
      {/* The ring art is larger than its node - the shadow bleeds past it - so
          it is placed by the frame's own negative insets, not stretched. */}
      <img
        src={spec.ring}
        alt=""
        className="absolute max-w-none select-none"
        style={{
          left: u(spec.ringOffset),
          top: 0,
          width: u(spec.ringW),
          height: u(spec.ringW),
        }}
      />
      {spec.inner ? (
        <img
          src={spec.inner}
          alt=""
          className="absolute select-none"
          style={{
            left: u(17.6),
            top: u(17.6),
            width: u(44.8),
            height: u(44.8),
          }}
        />
      ) : null}
      {/* The numeral is type, not artwork: 32px SemiBold in plain red, which is
          what `1913:649` draws.

          Centred on the white disc rather than placed by the frame's own x -
          -5, -8 and -12 from the centre line. Those three are one auto-width
          box hugging three different glyphs, so they describe a centre, and
          centring is what survives a font metric changing under it. */}
      <span
        className="absolute flex items-center justify-center font-semibold text-[red]"
        style={{
          left: u(17.6),
          top: u(17.6),
          width: u(44.8),
          height: u(44.8),
          fontSize: u(32),
          lineHeight: 1,
        }}
      >
        {stage}
      </span>
    </div>
  );
}

/**
 * A lesson node on the lesson path (`1913:937`): a 100px disc whose art runs
 * 111.36 across, because the drop shadow bleeds past the node on three sides.
 *
 * A locked node is a real control - it opens the unlock sheet - so it renders
 * as a button and says it is locked, rather than sitting there inert.
 */
export function PathNodeMark({
  src,
  label,
  current = false,
  onSelect,
}: {
  src: string;
  label: string;
  /**
   * The lesson the student is on.
   *
   * The path has two node arts - a padlock and the tick - so a finished lesson
   * and the one actually in reach were drawn identically, and "where am I"
   * had no answer on the screen. The one in reach gets a ring, which is the
   * same device the stage markers already use rather than a new one.
   */
  current?: boolean;
  onSelect?: (trigger: HTMLButtonElement) => void;
}) {
  const art = (
    <>
      {current ? (
        <span
          aria-hidden
          className="absolute rounded-full ring-[#1684ff]"
          style={{
            left: u(-6),
            top: u(-6),
            width: u(112),
            height: u(112),
            // Scales with the artboard, so the ring keeps its weight on a phone.
            boxShadow: `0 0 0 ${u(4)} #1684ff`,
            borderRadius: "9999px",
          }}
        />
      ) : null}
      <img
        src={src}
        alt=""
        className="absolute max-w-none select-none"
        style={{
          left: u(-5.68),
          top: 0,
          width: u(111.36),
          height: u(111.36),
        }}
      />
    </>
  );

  if (!onSelect) {
    return (
      <div
        className="relative shrink-0"
        style={{ width: u(100), height: u(100) }}
        role="img"
        aria-label={label}
      >
        {art}
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => onSelect(event.currentTarget)}
      className="se-press focus-visible:ring-ring relative shrink-0 rounded-full outline-none focus-visible:ring-2"
      style={{ width: u(100), height: u(100) }}
    >
      {art}
    </button>
  );
}

/**
 * A 1px `#737373` rule. The frame draws these as SVG lines; a 1px row of the
 * same colour is the same pixel, without six near-identical files.
 *
 * `width` is a CSS length rather than artboard units because the rules are the
 * one thing on these pages measured against something other than the artboard:
 * each ends on the edge of the pill it meets. See `RULE_HALF`.
 */
export function PathRule({
  top,
  left,
  width,
  rotate,
}: {
  top: number;
  left: string;
  width: string;
  /** Rule 5's right half is off level by 0.19deg in the frame. */
  rotate?: number;
}) {
  return (
    <div
      aria-hidden
      className="absolute bg-[#737373]"
      style={{
        top: u(top),
        left,
        width,
        height: "1px",
        rotate: rotate ? `${rotate}deg` : undefined,
      }}
    />
  );
}

/** Half the 274-wide subject pill: where a rule has to stop. */
export const PILL_HALF = 137;

/**
 * The span of one rule - artboard edge to pill edge.
 *
 * Both halves are the same length whatever the group's own nudge is: the left
 * one runs from `nudge` to `50% + nudge - 137` and the right from
 * `50% + nudge + 137` to `100% + nudge`, and the nudge cancels out of both.
 */
export const RULE_HALF = `calc(50% - ${u(PILL_HALF)})`;

/** A subject peak with its label pill (`2429:1866` and siblings). */
export function PeakNode({
  peakSrc,
  peakTop,
  peakLeft,
  pillTop,
  pillLeft,
  pillHeight,
  labelTop,
  label,
  to,
}: {
  peakSrc: string;
  peakTop: number;
  /** Offset of the peak's left edge from the 41.67% line. */
  peakLeft: number;
  pillTop: number;
  /** Offset of the pill's centre from the artboard's centre. */
  pillLeft: number;
  pillHeight: number;
  labelTop: number;
  label: string;
  to?: string;
}) {
  const body = (
    <>
      <img
        src={peakSrc}
        alt=""
        className="absolute select-none"
        style={{
          left: `calc(41.67% + ${u(peakLeft)})`,
          top: u(peakTop),
          width: u(170),
          height: u(161.644),
        }}
      />
      <div
        className="absolute bg-[#1684ff]"
        style={{
          left: `calc(50% + ${u(pillLeft)})`,
          translate: "-50%",
          top: u(pillTop),
          width: u(274),
          height: u(pillHeight),
          borderRadius: u(30),
        }}
      />
      {/* Centred on the artboard, not placed by its own x. The frame gives each
          label a hard left - -50, -51, -70, -27, -66, -31 - but those are just
          the six frame strings centred on the 50% line, and the six labels here
          come from `/learning-path`, so any fixed x is wrong the moment a
          subject is named something else. Centring is what the frame means. */}
      <p
        className="absolute font-medium whitespace-nowrap text-white"
        style={{
          left: "50%",
          translate: "-50%",
          top: u(labelTop),
          fontSize: u(24),
          lineHeight: u(21),
        }}
      >
        {label}
      </p>
    </>
  );

  if (!to) return <div className="contents">{body}</div>;

  return (
    <Link
      to={to}
      aria-label={label}
      className="focus-visible:ring-ring contents outline-none focus-visible:ring-2"
    >
      {body}
    </Link>
  );
}

/**
 * The progress card (`2429:1976`).
 *
 * A 1239x127 panel whose row runs `41%` on the left and the title over the bar
 * on the right, so it is `dir="ltr"` - the one block on this screen the frame
 * does not mirror - with the Arabic title right-aligned inside it.
 */
export function ProgressCard({
  top,
  value,
  title,
}: {
  top: number;
  /** `learningProgress` from the dashboard, or null while it loads. */
  value: number | null;
  title: string;
}) {
  /* Drawn here rather than exported as artwork, in the export's own colours,
     from the same number the figure beside it uses - so the fill always
     reflects what the student has actually completed. */
  const pct =
    value === null || !Number.isFinite(value)
      ? null
      : Math.min(100, Math.max(0, value));
  const percent = pct === null ? "" : `${Math.round(pct)}%`;

  return (
    <section
      className="se-progress-card absolute bg-white"
      style={{
        left: u(100),
        top: u(top),
        width: u(1239),
        height: u(127),
        borderRadius: u(30),
        paddingTop: u(34),
        paddingInlineStart: u(34),
        paddingInlineEnd: u(80),
        paddingBottom: u(27),
        filter: `drop-shadow(0 ${u(-2)} ${u(3)} rgba(0,0,0,0.25)) drop-shadow(0 ${u(6)} ${u(2.5)} rgba(0,0,0,0.25))`,
      }}
    >
      <div
        dir="ltr"
        className="se-progress-row flex items-end justify-center"
        style={{ gap: u(30) }}
      >
        <p
          className="se-progress-pct shrink-0 font-bold text-black"
          style={{ fontSize: u(20), lineHeight: u(21) }}
        >
          {percent}
        </p>

        <div
          className="se-progress-col flex shrink-0 flex-col items-end"
          style={{ width: u(1054), gap: u(37) }}
        >
          {/* `dir="rtl"`, against the row's own `ltr`.
              The row is `ltr` so the percentage stays at the left, but the
              title inherited it, and under an LTR base direction the trailing
              `:` is a neutral at the end of the paragraph - so the bidi
              algorithm gives it the base direction and parks it hard against
              the right edge, detached from the words it belongs to. Restating
              the direction here puts it back at the end of the sentence, which
              in Arabic is the left. Layout is unaffected: only the text's own
              bidi resolution changes. */}
          <p
            dir="rtl"
            className="se-progress-title w-full text-start font-semibold text-black"
            style={{ fontSize: u(30), lineHeight: u(21) }}
          >
            {title}
          </p>

          {/* The bar is 15.96 tall and hangs 7.5 above its 8.46 slot. The fill
              runs from the right, the way the export draws it. */}
          <div
            className="relative w-full"
            style={{ height: u(8.463) }}
            role="img"
            aria-label={
              pct === null ? "جارٍ حساب التقدم" : `${percent} مكتمل`
            }
          >
            <span
              aria-hidden
              className="absolute rounded-full bg-[#E8F6F8]"
              style={{ inset: `${u(-7.5)} 0 auto 0`, height: u(15.9631) }}
            />
            <span
              aria-hidden
              className="absolute rounded-full bg-[#1DBF90]"
              style={{
                top: u(-7.5),
                right: 0,
                width: `${pct ?? 0}%`,
                height: u(15.9631),
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * The chat button (`2429:1892`): a 50px blue square on a 15 radius.
 *
 * Anchored to the viewport above the tab bar rather than to a point on the
 * artboard - see `.se-message-fab` - so it stays reachable however far down
 * the path the student has scrolled.
 */
export function MessageFab({ className }: { className?: string }) {
  return (
    <Link
      to="/student/messages"
      aria-label="الرسائل"
      className={cn(
        "se-message-fab focus-visible:ring-ring absolute flex items-center justify-center bg-[#1684ff] outline-none focus-visible:ring-2",
        className,
      )}
      style={{
        width: u(50),
        height: u(50),
        borderRadius: u(15),
      }}
    >
      <img
        src={chatGlyph}
        alt=""
        className="select-none"
        style={{ width: u(26.5), height: u(25.412) }}
      />
    </Link>
  );
}
