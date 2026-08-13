import { useId, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Segmented one-time-code field (`2265:7561`, `2265:7630`, and the auth reset
 * flow).
 *
 * Five real inputs rather than one input styled to look like five: a single
 * field cannot show which character the caret is on, and SMS autofill and
 * password managers both key off `autocomplete="one-time-code"` on a real
 * input.
 *
 * The row is `dir="ltr"` inside an otherwise right-to-left page. A verification
 * code is a Latin numeric string, so the first digit belongs on the left and
 * typing flows rightwards - the same rule the app applies to emails, phone
 * numbers and IDs.
 *
 * The value is a plain string with no gaps: deleting a digit closes up rather
 * than leaving a hole, so a caller can test completeness with `length` alone.
 */
export function CodeInput({
  value,
  onChange,
  length = 5,
  label,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  /** Names the group; each box also announces its own position. */
  label: string;
  className?: string;
}) {
  const groupId = useId();
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const focus = (index: number) => {
    const box = boxes.current[Math.max(0, Math.min(length - 1, index))];
    box?.focus();
    box?.select();
  };

  const typeAt = (index: number, digits: string) => {
    const chars = value.split("");
    // Replace from `index`, or append when typing past the end. Pasting a whole
    // code into any box fills from there.
    for (let i = 0; i < digits.length && index + i < length; i++) {
      chars[Math.min(index + i, chars.length)] = digits[i];
    }
    onChange(chars.join("").slice(0, length));
    focus(index + digits.length);
  };

  const deleteAt = (index: number) => {
    const chars = value.split("");
    chars.splice(index, 1);
    onChange(chars.join(""));
  };

  return (
    <div
      dir="ltr"
      role="group"
      aria-labelledby={groupId}
      className={cn("flex justify-center gap-2 sm:gap-6", className)}
    >
      <span id={groupId} className="sr-only">
        {label}
      </span>

      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          value={value[i] ?? ""}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`الخانة ${i + 1} من ${length}`}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/g, "");
            if (digits) typeAt(i, digits);
          }}
          onKeyDown={(event) => {
            if (event.key === "Backspace") {
              event.preventDefault();
              if (value[i]) deleteAt(i);
              else if (i > 0) {
                deleteAt(i - 1);
                focus(i - 1);
              }
              return;
            }
            if (event.key === "ArrowLeft") focus(i - 1);
            if (event.key === "ArrowRight") focus(i + 1);
          }}
          onFocus={(event) => event.target.select()}
          className={cn(
            // `2414:2499`: 64x64, white, `#a9a9a9` hairline, 8px radius. Scaled
            // down below `sm` because five 64px boxes and four 24px gaps come
            // to 416px, which will not fit a 375px screen's dialog.
            "size-11 rounded-[8px] border border-[#a9a9a9] bg-white text-center text-xl font-semibold tabular-nums sm:size-16",
            "focus-visible:border-primary focus-visible:ring-ring outline-none focus-visible:ring-2",
          )}
        />
      ))}
    </div>
  );
}
