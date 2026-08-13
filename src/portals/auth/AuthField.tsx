import { Icon, type IconName } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * The one field every authentication screen uses.
 *
 * Shared so the sign-in form and the reset dialog cannot drift on anything the
 * frames agree about: a 64px box with an `#a9a9a9` hairline, a right-aligned
 * label above it, and the mark hugging the inline-start edge - the right, in
 * Arabic. Radius and padding differ between the two frames, so `variant`
 * reproduces each rather than picking one.
 *
 * The label and placeholder are right-aligned by inheriting the document
 * direction, not by a `text-*` override, so nothing here can centre Arabic
 * copy by accident.
 */
export function AuthField({
  id,
  variant = "page",
  label,
  placeholder,
  value,
  onChange,
  type = "text",
  leadingIcon,
  autoComplete,
  invalid,
  describedBy,
  trailing,
}: {
  id: string;
  /**
   * `page` is the sign-in frame's field: 14px radius, 25px padding, a 20px
   * label. `dialog` is the reset card's: 12px radius, 20px padding, a 14px
   * label. The two frames genuinely differ, so both are reproduced.
   */
  variant?: "page" | "dialog";
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "password" | "email";
  leadingIcon: IconName;
  autoComplete?: string;
  invalid?: boolean;
  describedBy?: string;
  /** Absolutely positioned extras, e.g. the password reveal toggle. */
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className={cn(
          "font-medium text-[#5f5f5f]",
          variant === "page"
            ? "text-[16px] leading-[26px] tall:text-[18px] tall:leading-[34px] lg:tall:text-[20px] lg:tall:leading-[42px]"
            : "text-[14px] leading-[34px]",
        )}
      >
        {label}
      </label>

      <div className="relative">
        <Icon
          name={leadingIcon}
          size={24}
          className={cn(
            "pointer-events-none absolute inset-y-0 my-auto text-[#5f5f5f]",
            variant === "page" ? "start-[25px]" : "start-[20px]",
          )}
        />
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={invalid}
          aria-describedby={invalid ? describedBy : undefined}
          className={cn(
            "h-14 w-full border border-[#a9a9a9] bg-transparent text-[16px] transition-colors placeholder:text-[#969696] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive outline-none tall:h-16",
            variant === "page"
              ? "rounded-[14px] ps-[59px] pe-[25px]"
              : "rounded-[12px] ps-[52px] pe-[20px]",
          )}
        />
        {trailing}
      </div>
    </div>
  );
}

/**
 * The full-width action every auth screen ends with: 64px tall, 14px radius,
 * 24px bold, filled with the portal's accent.
 *
 * The fill comes from the frame, not from the accent token: the frames use
 * hand-picked hues a shade off the `#1684FF` their own links use, and those are
 * reproduced as drawn.
 */
export function AuthSubmit({
  children,
  fillClass,
  disabled,
  onClick,
  type = "submit",
}: {
  children: React.ReactNode;
  /** Fill straight from the frame - these are not the accent token. */
  fillClass: string;
  disabled?: boolean;
  onClick?: () => void;
  type?: "submit" | "button";
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "h-14 w-full rounded-[14px] text-[18px] font-bold text-white transition-opacity hover:opacity-90 disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 outline-none tall:h-16 tall:text-[20px] lg:tall:text-[24px]",
        fillClass,
      )}
    >
      {children}
    </button>
  );
}
