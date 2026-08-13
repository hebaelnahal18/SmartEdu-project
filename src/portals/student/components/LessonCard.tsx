import { StudentStage } from "@/portals/student/components/StudentStage";
import { CroppedImage } from "@/components/CroppedImage";
import { StudentLogo } from "@/portals/student/components/StudentChrome";
import { u } from "@/portals/student/unit";
import { cn } from "@/lib/utils";
import audioDisc from "@/assets/student/audio-disc.svg";
import bookmarkSrc from "@/assets/student/bookmark.svg";
import bookmarkSavedSrc from "@/assets/student/bookmark-saved.svg";
import speakerGlyph from "@/assets/student/glyph-speaker.svg";
import snailGlyph from "@/assets/student/glyph-snail.svg";

/**
 * The vocabulary card (`1913:1119`, `1913:1138`, `2057:916`, `2054:788`,
 * `1913:1155`).
 *
 * One 1440x1024 skeleton across all five: the mark at 97/29, the close control
 * at 1319/63, a 1124x372 picture at 152, a 1124x264 `#c5daff` panel at 567, and
 * a 1124x70 action at 904.
 *
 * What actually varies between them is the picture treatment - one fills with
 * no border, three fill inside a 3px `#1684ff` border, one of those through a
 * crop window, and two letterbox inside the border - plus the saved state of the
 * bookmark and, on `1913:1155` alone, an English action label. None of that is
 * normalised.
 */

/** The close control (`2429:2097`): two 2.625 strokes with round caps. */
export function CloseX({
  onClick,
  className,
  style,
}: {
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="إغلاق"
      className={cn(
        "focus-visible:ring-ring absolute rounded-xs outline-none focus-visible:ring-2",
        className,
      )}
      style={{ width: u(21), height: u(19.688), ...style }}
    >
      <svg viewBox="0 0 21 19.688" className="size-full" aria-hidden>
        <g
          stroke="black"
          strokeWidth="2.625"
          strokeLinecap="round"
          fill="none"
        >
          <line x1="1.3125" y1="1.3125" x2="19.6875" y2="18.375" />
          <line x1="19.6875" y1="1.3125" x2="1.3125" y2="18.375" />
        </g>
      </svg>
    </button>
  );
}

/** A 52px white disc with a glyph, at the frame's own offsets. */
function AudioButton({
  left,
  glyph,
  glyphLeft,
  glyphTop,
  glyphWidth,
  glyphHeight,
  label,
  onClick,
}: {
  left: number;
  glyph: string;
  glyphLeft: number;
  glyphTop: number;
  glyphWidth: number;
  glyphHeight: number;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="focus-visible:ring-ring absolute rounded-full outline-none focus-visible:ring-2"
      style={{
        left: u(left),
        /* Panel-relative: the frame's 597 against the panel's own 567. */
        top: u(597 - 567),
        width: u(52),
        height: u(52),
      }}
    >
      <img src={audioDisc} alt="" className="absolute inset-0 size-full" />
      <img
        src={glyph}
        alt=""
        className="absolute max-w-none select-none"
        style={{
          left: u(glyphLeft - left),
          top: u(glyphTop - 597),
          width: u(glyphWidth),
          height: u(glyphHeight),
        }}
      />
    </button>
  );
}

export interface LessonCardData {
  /** Picture for the top card. */
  image: string;
  /** `cover` fills the card, `contain` letterboxes it, `crop` is a window. */
  fit: "cover" | "contain" | "crop";
  /** Only `1913:1119` draws the picture without the 3px `#1684ff` border. */
  bordered?: boolean;
  /** Figma's transform, for `fit: "crop"`. */
  crop?: { w: string; h: string; left: string; top: string };
  /** The word, split so the elongated letter can carry its own colour. */
  word: { text: string; red?: boolean }[];
  /** The line under the rule. */
  caption: string;
  /** `1913:1155` labels its action in English. */
  action: string;
  /** `1913:1155` shows the word already saved. */
  saved?: boolean;
}

export function LessonCard({
  card,
  onClose,
  onNext,
  onSave,
  onPlay,
  saveRef,
  children,
}: {
  card: LessonCardData;
  onClose?: () => void;
  onNext?: () => void;
  onSave?: (trigger: HTMLButtonElement) => void;
  onPlay?: (rate: "normal" | "slow") => void;
  saveRef?: React.RefObject<HTMLButtonElement | null>;
  /** Sheets drawn over the card (`2429:2194`, `1913:1202`). */
  children?: React.ReactNode;
}) {
  return (
    <StudentStage>
      <div className="relative w-full" style={{ height: u(1024) }}>
        <StudentLogo
          className="absolute"
          style={{ left: u(97), top: u(29), width: u(85), height: u(85) }}
          label="SmartEdu"
        />

        <CloseX onClick={onClose} style={{ left: u(1319), top: u(63) }} />

        {/* Picture. */}
        <div
          className={cn(
            "absolute overflow-hidden",
            card.bordered && "border-[3px] border-solid border-[#1684ff]",
          )}
          style={{
            left: u(158),
            top: u(152),
            width: u(1124),
            height: u(372),
            borderRadius: u(20),
          }}
        >
          {card.fit === "crop" && card.crop ? (
            <CroppedImage
              src={card.image}
              box={{ inset: 0, width: "100%", height: "100%" }}
              crop={card.crop}
            />
          ) : (
            <img
              src={card.image}
              alt=""
              className={cn(
                "size-full select-none",
                card.fit === "cover" ? "object-cover" : "object-contain",
              )}
              style={{ borderRadius: u(20) }}
            />
          )}
        </div>

        {/* Word panel. */}
        <div
          className="absolute bg-[#c5daff]"
          style={{
            left: u(158),
            top: u(567),
            width: u(1124),
            height: u(264),
            borderRadius: u(20),
          }}
        >
          <AudioButton
            left={188 - 158}
            glyph={speakerGlyph}
            glyphLeft={199 - 158}
            glyphTop={609}
            glyphWidth={30}
            glyphHeight={28}
            label="استماع"
            onClick={() => onPlay?.("normal")}
          />
          <AudioButton
            left={264 - 158}
            glyph={snailGlyph}
            glyphLeft={275 - 158}
            glyphTop={610}
            glyphWidth={30}
            glyphHeight={27}
            label="استماع بطيء"
            onClick={() => onPlay?.("slow")}
          />

          <button
            ref={saveRef}
            type="button"
            onClick={(event) => onSave?.(event.currentTarget)}
            aria-label={card.saved ? "محفوظة في قائمة" : "حفظ في قائمة"}
            aria-pressed={card.saved}
            className="focus-visible:ring-ring absolute rounded-xs outline-none focus-visible:ring-2"
            style={
              card.saved
                ? {
                    left: u(1168 - 158),
                    top: u(619 - 567),
                    width: u(46.115),
                    height: u(45),
                  }
                : {
                    left: u(1199 - 158),
                    top: u(608 - 567),
                    width: u(23.8),
                    height: u(30.6),
                  }
            }
          >
            {card.saved ? (
              <img
                src={bookmarkSavedSrc}
                alt=""
                className="absolute max-w-none select-none"
                style={{ left: 0, top: 0, width: "100%", height: "111.45%" }}
              />
            ) : (
              /* The stroke bleeds past the node, so the art runs 27.2x34. */
              <img
                src={bookmarkSrc}
                alt=""
                className="absolute max-w-none select-none"
                style={{
                  left: "-7.14%",
                  top: "-5.56%",
                  width: "114.28%",
                  height: "111.12%",
                }}
              />
            )}
          </button>

          <p
            className="absolute text-center font-bold text-black"
            style={{
              left: 0,
              right: 0,
              top: u(657 - 567),
              fontSize: u(32),
              lineHeight: u(65),
            }}
          >
            {card.word.map((part, i) => (
              <span key={i} style={part.red ? { color: "red" } : undefined}>
                {part.text}
              </span>
            ))}
          </p>

          <div
            aria-hidden
            className="absolute bg-[#555353]"
            style={{
              left: u(262 - 158),
              top: u(755 - 567),
              width: u(918),
              height: "1px",
            }}
          />

          <p
            className="absolute text-center font-semibold text-[#555353]"
            style={{
              left: 0,
              right: 0,
              top: u(755 - 567),
              fontSize: u(20),
              lineHeight: u(65),
            }}
          >
            {card.caption}
          </p>
        </div>

        {/* Action. */}
        <button
          type="button"
          onClick={onNext}
          className="focus-visible:ring-ring absolute flex items-center justify-center bg-[#1684ff] font-semibold text-white outline-none focus-visible:ring-2"
          style={{
            left: u(158),
            top: u(904),
            width: u(1124),
            height: u(70),
            borderRadius: u(20),
            fontSize: u(30),
            lineHeight: u(40),
          }}
        >
          {card.action}
        </button>

        {children}
      </div>
    </StudentStage>
  );
}
