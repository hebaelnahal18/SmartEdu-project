import { Link } from "react-router-dom";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useChildRecord } from "@/hooks/api/useGuardian";
import { dateAr } from "@/lib/api-format";
import { cn } from "@/lib/utils";
import type { GuardianChild } from "@/api/types/guardian";

/**
 * The child identity card that opens every parent screen (frame `1978:665`).
 *
 * A parent with more than one child needs to know which one they are looking at
 * on every screen, so this is a shared header rather than something each page
 * redraws.
 *
 * The frame is a single 12px-padded white row on a 12 radius, its six groups
 * spaced 40 apart and read from the inline-start edge: the portrait, the
 * child's name and school, two labelled metadata columns, the profile link and
 * the switcher. Every measurement below is the frame's own.
 *
 * **Direction.** Figma exports this row left-to-right, so within each group the
 * label leads and the glyph trails. The portal is RTL, where the first child in
 * a flex row is drawn at the *right*, so the DOM order here is the frame read
 * right-to-left - glyph first, label second. Written the way Figma emits it,
 * every icon lands on the wrong side of its own label.
 *
 * **Colours.** `#feeff7` and `#cb0079` are the parent portal's `--accent` and
 * `--accent-foreground` (`styles/portals.css`), and `#3d3c3c` is `--body`, so
 * the frame's hexes are the tokens rather than literals.
 *
 * `child` is nullable so the card can hold its own footprint while `/children`
 * is still in flight - otherwise every page shifts down when the header
 * appears.
 */

/** The frame's row height: a 100px portrait inside 12px of padding. */
const ROW_HEIGHT = 124;

/** `2009:793`: a 72px portrait inside 16px of padding. */
const COMPACT_HEIGHT = 104;

export function ChildHeader({
  child,
  children: allChildren,
  onChange,
  variant = "full",
}: {
  child: GuardianChild | null;
  children: GuardianChild[];
  onChange: (id: number) => void;
  /** "compact" drops the two metadata columns, as on the grades screen. */
  variant?: "full" | "compact";
}) {
  /* Only the date of birth needs this, and only on the full row - the compact
     variant drops the column that would show it, so it asks for nothing. */
  const record = useChildRecord(
    variant === "full" ? child?.studentId : undefined,
  );
  const birthDate = record.data?.dateOfBirth;

  if (!child) {
    return (
      <Skeleton
        style={{ height: variant === "full" ? ROW_HEIGHT : COMPACT_HEIGHT }}
        className="rounded-md"
      />
    );
  }

  /* Two frames, not one component with a section switched off. `2009:793` is
     its own thing: a shorter card on a soft shadow, a 72px portrait, smaller
     type, and a *labelled* switcher rather than the bare chevron - the screens
     it opens have no room for the metadata columns and no second control. */
  if (variant === "compact") {
    return (
      <section
        className="bg-card flex flex-wrap items-center justify-between gap-4 rounded-md p-4 shadow-[0_4px_20px_rgba(0,0,0,0.08)]"
        style={{ minHeight: COMPACT_HEIGHT }}
      >
        <div className="flex min-w-0 items-center gap-6">
          <Avatar className="size-[72px] shrink-0">
            {child.imageUrl ? (
              <AvatarImage src={child.imageUrl} alt="" />
            ) : null}
            <AvatarFallback className="text-xl">
              {(child.fullName ?? "").slice(0, 2)}
            </AvatarFallback>
          </Avatar>

          <div className="flex min-w-0 flex-col gap-2 text-start">
            <h2 className="truncate text-[20px] leading-normal font-semibold text-black">
              {child.fullName}
            </h2>
            <p className="text-body truncate text-[14px] leading-normal">
              {child.className}
            </p>
            <p className="text-brand-pink-700 truncate text-[14px] leading-normal">
              {child.schoolName}
            </p>
          </div>
        </div>

        <ChildSwitcher
          child={child}
          allChildren={allChildren}
          onChange={onChange}
          labelled
        />
      </section>
    );
  }

  return (
    <section
      className="bg-card flex flex-wrap items-center gap-10 rounded-md p-3"
      style={{ minHeight: ROW_HEIGHT }}
    >
      <Avatar className="h-[100px] w-[107px] shrink-0">
        {child.imageUrl ? (
          <AvatarImage src={child.imageUrl} alt="" className="aspect-auto" />
        ) : null}
        <AvatarFallback className="text-2xl">
          {(child.fullName ?? "").slice(0, 2)}
        </AvatarFallback>
      </Avatar>

      {/* The frame fixes this block at 246. A minimum rather than a fixed
          width: the name and class are the one thing that must not be clipped,
          so when the row runs out of space it wraps and gives them a line. */}
      <div className="flex min-w-[246px] flex-1 flex-col gap-2 text-start">
        <h2 className="text-[24px] leading-normal font-semibold text-black">
          {child.fullName}
        </h2>
        <p className="text-body text-[16px] leading-normal">{child.className}</p>
        <p className="text-accent-foreground text-[16px] leading-normal">
          {child.schoolName}
        </p>
      </div>

      {variant === "full" ? (
        <>
          <MetaColumn
            icon="teachers"
            iconSize={41}
            label="رقم الطالب"
            /* `tabular-nums`: a student number is a code, not a quantity, so
               the digits line up rather than shifting the column. */
            value={child.studentNumber}
            valueClassName="tabular-nums"
            width={75}
          />

          {/* Omitted rather than dashed when the record does not arrive: the
              row is complete without it, and "—" under a label reads as data
              the school is missing rather than as a request that failed. */}
          {birthDate ? (
            <MetaColumn
              icon="schedule"
              iconSize={30}
              label="تاريخ الميلاد"
              value={dateAr(birthDate)}
              width={91}
            />
          ) : null}
        </>
      ) : null}

      {/* Every field the guardian API exposes about a child that is not
          already on this row - grade level, risk status, the full linked
          record - lives on the settings screen, so that is where the frame's
          profile link goes. */}
      <Link
        to="/parent/settings"
        className="bg-accent text-accent-foreground focus-visible:ring-ring flex shrink-0 items-center justify-center gap-2.5 rounded-sm p-[5px] text-[12px] outline-none focus-visible:ring-2"
      >
        <Icon name="parents" size={24} />
        عرض الملف الشخصي
      </Link>

      <ChildSwitcher
        child={child}
        allChildren={allChildren}
        onChange={onChange}
      />
    </section>
  );
}

/** One labelled figure: the frame's glyph, then its label and value. */
function MetaColumn({
  icon,
  iconSize,
  label,
  value,
  valueClassName,
  width,
}: {
  icon: IconName;
  iconSize: number;
  label: string;
  value: string;
  valueClassName?: string;
  /** The frame's own width for the text column. */
  width: number;
}) {
  return (
    <div className="flex shrink-0 items-center gap-3.5">
      <Icon name={icon} size={iconSize} className="text-foreground" />
      <div
        className="text-body flex flex-col gap-2 text-start text-[12px] leading-normal"
        style={{ width }}
      >
        <span>{label}</span>
        <span className={cn("whitespace-nowrap", valueClassName)}>{value}</span>
      </div>
    </div>
  );
}

/**
 * The frame's chevron button.
 *
 * It is the child switcher: this portal is scoped to one student at a time and
 * the choice has to be changeable from every screen. A guardian with a single
 * linked child has nothing to switch to, so the control keeps its place in the
 * row - the frame draws it either way - and says why it is inert rather than
 * opening a menu with one entry in it.
 */
function ChildSwitcher({
  child,
  allChildren,
  onChange,
  labelled = false,
}: {
  child: GuardianChild;
  allChildren: GuardianChild[];
  onChange: (id: number) => void;
  /** `2009:793` names the control; `1978:665` draws the chevron on its own. */
  labelled?: boolean;
}) {
  const trigger = cn(
    "bg-accent text-accent-foreground focus-visible:ring-ring flex shrink-0 items-center justify-center outline-none focus-visible:ring-2",
    labelled
      ? "gap-2 rounded-sm px-3 py-2 text-[13px] font-medium"
      : "h-9 w-[37px] rounded-[9px]",
  );

  /* The label leads and the chevron trails it. The frame puts the chevron at
     the higher x, and that is the *end* of a left-to-right export, not the
     right-hand start of an RTL row - so mirrored it closes the pill at the
     left, which is also where a disclosure chevron belongs. */
  const face = (
    <>
      {labelled ? "تبديل الطفل" : null}
      <Icon name="arrowDown" size={labelled ? 16 : 21} />
    </>
  );

  if (allChildren.length < 2) {
    return (
      <button
        type="button"
        disabled
        title="لا يوجد طفل آخر مرتبط بحسابك"
        aria-label="تبديل الطفل"
        className={cn(trigger, "disabled:opacity-60")}
      >
        {face}
      </button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={`تبديل الطفل، المختار حاليًا ${child.fullName}`}
        className={trigger}
      >
        {face}
      </DropdownMenuTrigger>

      <DropdownMenuContent>
        {allChildren.map((option) => (
          <DropdownMenuItem
            key={option.studentId}
            onSelect={() => onChange(option.studentId)}
            className={cn(
              option.studentId === child.studentId &&
                "text-accent-foreground font-semibold",
            )}
          >
            {option.fullName}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
