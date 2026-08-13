
import { ProgressBar } from "@/components/data/ProgressBar";
import { TrendChart } from "@/components/charts/TrendChart";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningPath, useStudentDashboard } from "@/hooks/api/useStudent";
import { u } from "@/portals/student/unit";
import { formatNumber } from "@/lib/format";
import { displayDay } from "@/lib/api-format";
import { cn } from "@/lib/utils";
import coinSrc from "@/assets/student/coin.webp";
import diamondSrc from "@/assets/student/diamond.webp";
import fireSrc from "@/assets/student/stat-fire.svg";
import targetSrc from "@/assets/student/stat-target.webp";
import coursesSrc from "@/assets/student/stat-courses.svg";
import badgeDefaultSrc from "@/assets/student/badge-default.webp";

/**
 * The student's own page (`2215:936`, "لوحة تحكم الطالب").
 *
 * Five bands down the artboard: the identity card, `تقدمي` over four stat
 * tiles, `التقييمات` over four rating tiles, the weekly XP chart, and `شارات`.
 * Every offset below is the frame's own, shifted up by the 100px top bar - a
 * `top` here is the frame's `top` minus 100. The page does not end on a fixed
 * figure: the badges card is the last band and the only one that grows, so the
 * height comes from `profileHeight`.
 *
 * From `md` up everything sits at those coordinates; below `md` the same DOM
 * reflows into the portal's phone column, on the pattern the review and
 * assignments screens use. The split works because positions live in inline
 * styles - they stop applying the moment an element goes static - while every
 * breakpoint-dependent size is a `max-md:`/`md:` class, and the grouping
 * wrappers are `md:contents` so at frame size the children still anchor to the
 * page.
 *
 * The frame is not regular and is not tidied up: the streak tile sits 1 below
 * its three neighbours, and the four rating tiles put their bars at three
 * different heights.
 *
 * Everything here comes from `/api/StudentDashboard/my-dashboard` except the
 * course count, which that endpoint does not report - it is the number of
 * distinct subjects on the learning path, so that query runs alongside.
 */

/** The portal reads figures in Arabic-Indic; the frame drew Latin. */
const num = (n: number) => formatNumber(n, "arabic");

/**
 * The four `تقدمي` tiles, in reading order - the frame's rightmost first.
 *
 * Order is what the phone grid follows; at frame size each tile is placed by
 * its own `left`, so the two cannot drift apart.
 *
 * `مساقات` sets its figure at 20 SemiBold where the other three use 24 Medium.
 * That is the frame, not a slip in the reading, so it is carried per tile
 * rather than averaged into one rule.
 */
const STAT_SLOTS = [
  { id: "courses", label: "مساقات", left: 1086, top: 412, accent: "#b659ff", icon: coursesSrc, iconLeft: 1146.96, iconTop: 442, iconW: 35.714, iconH: 40, textLeft: 1212.95, valueTop: 437, labelTop: 470, valueSize: 20, valueWeight: 600 },
  { id: "xp", label: "إجمالي نقاط الخبرة", left: 757, top: 412, accent: "#fff837", icon: coinSrc, iconLeft: 774, iconTop: 433, iconW: 61, iconH: 61, textLeft: 845.95, valueTop: 438, labelTop: 469, valueSize: 24, valueWeight: 500 },
  { id: "completion", label: "نسبة الانجاز", left: 428, top: 412, accent: "#1684ff", icon: targetSrc, iconLeft: 473, iconTop: 440, iconW: 42, iconH: 42, textLeft: 544.95, valueTop: 438, labelTop: 469, valueSize: 24, valueWeight: 500 },
  { id: "streak", label: "متتالية النهار", left: 100, top: 413, accent: "#ffa629", icon: fireSrc, iconLeft: 146, iconTop: 444, iconW: 31.365, iconH: 40, textLeft: 206.95, valueTop: 439, labelTop: 470, valueSize: 24, valueWeight: 500 },
] as const;

/**
 * The four `التقييمات` tiles, in the same reading order.
 *
 * `التقييم الكلي` is the frame's leftmost - so the last one read - and the only
 * one on a filled ground and without a second line.
 *
 * `barTop`/`barHeight` are the bar's **drawn** extent, not its node box. The
 * frame exports each bar as a 15-thick round-capped stroke hung above a much
 * shorter slot - 8 tall at 883 for three of them, 11 at 878 for the filled one
 * - so the node's own `top` sits ~7.5 below the pixels. Taking the node's
 * figure put every bar that far under its own percentage; these are the art's.
 */
const RATING_SLOTS = [
  { id: "academic", title: "تقييم اكاديمي", detail: "اختبارات , واجبات", left: 1087, titleLeft: 1319.95, barLeft: 1169.95, barTop: 775.5, barHeight: 15.5, pctLeft: 1134, pctTop: 772 },
  { id: "study", title: "تقييم دراسي", detail: "نسبة انجاز الدروس والوحدات", left: 758, titleLeft: 991, titleWidth: 226, barLeft: 840.95, barTop: 775.5, barHeight: 15.5, pctLeft: 805.5, pctTop: 772 },
  { id: "activity", title: "نشاط ومشاركة", detail: "مواظبة , حضور , تفاعل", left: 429, titleLeft: 662, barLeft: 511.95, barTop: 775.5, barHeight: 15.5, pctLeft: 476.5, pctTop: 772 },
  { id: "total", title: "التقييم الكلي", left: 100, titleLeft: 333.95, barLeft: 181.95, barTop: 773.1, barHeight: 15.9, pctLeft: 146, pctTop: 770, filled: true },
] as const;

/**
 * The badges card (`2250:1874`) and what it does to the page.
 *
 * It is the last band and the only one whose height is not fixed: the frame
 * draws a single 528-wide badge in a 1240 card, so two sit on a row and a
 * third wraps onto a second. Every other band is a fixed slot, so the page
 * height has to be derived from this one or a student with three badges pushes
 * the card down through the tab bar.
 *
 * The frame itself ends the card at 1801 with the bar at 1798 - it runs the
 * last 3 units underneath. `PAGE_END_PAD` is a deliberate departure: the card
 * is closed off with the same 40 the frame leaves above the first one, so the
 * band has air under it instead of disappearing behind the bar.
 */
const BADGES_TOP = 1510;
const BADGES_MIN_HEIGHT = 191;
const BADGE_CARD_PAD = 28;
const BADGE_ITEM_HEIGHT = 129;
const BADGE_GAP = 20;
const BADGES_PER_ROW = 2;
const PAGE_END_PAD = 40;

function badgesCardHeight(count: number): number {
  const rows = Math.max(1, Math.ceil(count / BADGES_PER_ROW));
  return Math.max(
    BADGES_MIN_HEIGHT,
    BADGE_CARD_PAD * 2 + rows * BADGE_ITEM_HEIGHT + (rows - 1) * BADGE_GAP,
  );
}

function profileHeight(badgeCount: number): number {
  return BADGES_TOP + badgesCardHeight(badgeCount) + PAGE_END_PAD;
}

export default function StudentProfilePage() {
  const dashboard = useStudentDashboard();
  /* Only for the course count. Its failure is not the page's failure: the
     tile reports a dash and the other four bands still render. */
  const path = useLearningPath();

  /* Read outside the boundary because the page's own height depends on it: the
     badges card is the last band and the only one that grows. */
  const pageHeight = profileHeight(dashboard.data?.badges.length ?? 0);

  return (
    <div
      className="relative w-full max-md:flex max-md:flex-col max-md:gap-5 max-md:px-4 max-md:py-5 md:h-[var(--se-profile-height)]"
      style={{ "--se-profile-height": u(pageHeight) } as React.CSSProperties}
    >
      <QueryBoundary query={dashboard} fallback={<ProfileSkeleton />}>
        {(data) => {
          const courses = path.data
            ? new Set(path.data.learningPath.map((l) => l.subjectId)).size
            : null;

          const statValue: Record<string, string> = {
            courses: courses === null ? "—" : num(courses),
            xp: `${num(data.progressive.totalExperiencePoints)} xp`,
            completion: `${num(Math.round(data.progressive.completionRate))} %`,
            streak: num(data.progressive.daySequence),
          };

          const ratingValue: Record<string, number> = {
            academic: data.ratings.academicEvaluation,
            study: data.ratings.studyEvaluation,
            activity: data.ratings.activityParticipation,
            total: data.ratings.totalRate,
          };

          return (
            <>
              <IdentityCard
                fullName={data.student.fullName}
                studentNumber={data.student.studentNumber}
                imageUrl={data.student.imageUrl}
                gradeLevel={data.student.gradeLevel}
                className_={data.student.className}
                average={data.ratings.totalRate}
              />

              <SectionHeading text="تقدمي" top={361} left={1252.05} />

              <div className="max-md:grid max-md:grid-cols-2 max-md:gap-3 md:contents">
                {STAT_SLOTS.map((slot) => (
                  <StatTile
                    key={slot.id}
                    slot={slot}
                    value={statValue[slot.id]}
                  />
                ))}
              </div>

              <SectionHeading text="التقييمات" top={564} left={1339.95} end />

              <div className="max-md:grid max-md:grid-cols-2 max-md:gap-3 md:contents">
                {RATING_SLOTS.map((slot) => (
                  <RatingTile
                    key={slot.id}
                    slot={slot}
                    value={ratingValue[slot.id]}
                  />
                ))}
              </div>

              {/* The frame rules the filled tile off from the other three. */}
              <div
                aria-hidden
                className="hidden bg-[#c0c0c0] md:absolute md:block"
                style={{ left: u(392), top: u(656), width: "1px", height: u(150) }}
              />

              <SectionHeading
                text="نقاط الخبرة لهذا الاسبوع"
                top={893}
                left={1181.55}
                centre
              />

              <WeeklyChart
                points={data.weeklyExperiencePoints}
                totalXp={data.progressive.totalExperiencePoints}
              />

              <SectionHeading text="شارات" top={1458} left={1294.55} centre />

              <Badges badges={data.badges} />
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}

/* -------------------------------------------------------------------------
   The identity card - 2227:1666, 1240x272 at (100, 140).

   The card is itself absolute, so it is the containing block for everything
   inside it: every offset below is the frame's own **minus the card's origin**,
   not minus the top bar the way the page-level ones are. The frame's percentage
   anchors resolve against the 1440 artboard and are therefore written out in
   units here - a `%` inside this card would resolve against its 1240 instead
   and land every child ~68 short.
   ------------------------------------------------------------------------- */

function IdentityCard({
  fullName,
  studentNumber,
  imageUrl,
  gradeLevel,
  className_,
  average,
}: {
  fullName: string;
  studentNumber: string;
  imageUrl: string;
  gradeLevel: string;
  className_: string;
  average: number;
}) {
  /* The frame's two chips carry a term and an academic year. The dashboard
     reports neither, so they carry what it does report about where the student
     sits - grade and class - and a chip with nothing behind it is dropped
     rather than shown empty. */
  const chips = [gradeLevel, className_].filter(Boolean);

  return (
    <section
      aria-labelledby="se-profile-name"
      className="border-[#bfbfbf] bg-white max-md:flex max-md:flex-col max-md:gap-4 max-md:rounded-2xl max-md:border max-md:p-4 max-md:shadow-[0_2px_0_0_rgba(0,0,0,0.25)] md:absolute md:h-[calc(var(--u)*272)] md:w-[calc(var(--u)*1240)] md:rounded-[calc(var(--u)*16.591)] md:border md:shadow-[0_calc(var(--u)*2)_0_0_rgba(0,0,0,0.25)]"
      style={{ left: u(100), top: u(40) }}
    >
      <div className="max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 md:contents">
        <div className="max-md:flex max-md:min-w-0 max-md:items-center max-md:gap-3 md:contents">
          <Avatar src={imageUrl} name={fullName} />

          <div className="max-md:min-w-0 md:contents">
            {/* `h2`, not `h1`: the bar above already carries the page's own
                heading, as it does on every student screen. */}
            <h2
              id="se-profile-name"
              /* Wraps on the phone rather than truncating: a name is the one
                 thing this page exists to show, and at 320 a real one does not
                 fit on a line beside the portrait. */
              className="font-semibold text-black max-md:text-start max-md:text-[16px] max-md:break-words md:absolute md:-translate-x-1/2 md:text-center md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*30)] md:whitespace-nowrap"
              style={{ left: u(987.55), top: u(56) }}
            >
              {fullName}
            </h2>

            <p
              className="font-medium text-[#1684ff] max-md:text-start max-md:text-[13px] md:absolute md:-translate-x-1/2 md:text-center md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*30)] md:whitespace-nowrap"
              style={{ left: u(988), top: u(104) }}
            >
              <span className="sr-only">الرقم الجامعي: </span>
              {studentNumber}
            </p>
          </div>
        </div>

        <AverageRing value={average} />
      </div>

      {/* The two chips: 270x64 each, at the frame's own x. */}
      <div className="max-md:flex max-md:flex-wrap max-md:gap-2 md:contents">
        {chips.map((chip, i) => (
          <p
            key={chip}
            className="flex items-center justify-center gap-[0.5em] border-[#bfbfbf] bg-white font-semibold text-black max-md:rounded-xl max-md:border max-md:px-3 max-md:py-2 max-md:text-[13px] md:absolute md:h-[calc(var(--u)*64)] md:w-[calc(var(--u)*270)] md:rounded-[calc(var(--u)*16.591)] md:border md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*30)] md:shadow-[0_calc(var(--u)*2)_0_0_rgba(0,0,0,0.25)]"
            style={{ left: u(i === 0 ? 920.05 : 640), top: u(163) }}
          >
            {/* The frame sets these as list items purely for the bullet. */}
            <span
              aria-hidden
              className="inline-block size-[0.3em] shrink-0 rounded-full bg-current"
            />
            {chip}
          </p>
        ))}
      </div>
    </section>
  );
}

/**
 * The 100px portrait.
 *
 * `imageUrl` is whatever the dashboard reports, which is routinely an empty
 * string; a broken URL is handled the same way, by hiding the image and
 * leaving the initials underneath it visible. Not the shared `Avatar`: that
 * one sizes in rem and this has to scale with the artboard.
 */
function Avatar({ src, name }: { src: string; name: string }) {
  /* Placed by class, not by inline style: the initials underneath are absolute
     at both widths, so this box has to stay `relative` on the phone - and a
     `relative` box honours `left`/`top`, which would drag it off its own row.
     Classes drop out at the breakpoint; inline styles do not. */
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full bg-[#c5daff] max-md:size-14 md:absolute md:top-[calc(var(--u)*45)] md:left-[calc(var(--u)*1089.95)] md:size-[calc(var(--u)*100)]"
    >
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center font-semibold text-[#1684ff] max-md:text-[18px] md:text-[length:calc(var(--u)*32)]"
      >
        {name.slice(0, 1)}
      </span>
      {src ? (
        <img
          src={src}
          alt=""
          className="relative size-full object-cover select-none"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      ) : null}
    </span>
  );
}

/**
 * The `المعدل` dial - 2227:1659, a 126px ring at (153, 213).
 *
 * Drawn rather than imported: the frame exports it as two flat arcs, and the
 * sweep is a real number. `#c5daff` is the frame's track and `#1684ff` its
 * fill, the same pair the rating bars use.
 */
function AverageRing({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const radius = 59;
  const circumference = 2 * Math.PI * radius;

  /* Placed by class for the same reason as the portrait: the value row and the
     caption are absolute at both widths, so this stays `relative` on the phone
     and must not carry a `left`/`top` it would then obey. */
  return (
    <div
      className="relative shrink-0 max-md:size-[92px] md:absolute md:top-[calc(var(--u)*73)] md:left-[calc(var(--u)*53)] md:size-[calc(var(--u)*126)]"
      role="img"
      aria-label={`المعدل: ${num(Math.round(pct))}٪`}
    >
      <svg viewBox="0 0 126 126" className="absolute inset-0 size-full -rotate-90">
        <circle cx="63" cy="63" r={radius} fill="none" stroke="#c5daff" strokeWidth="8" />
        <circle
          cx="63"
          cy="63"
          r={radius}
          fill="none"
          stroke="#1684ff"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct / 100)}
        />
      </svg>

      {/* Value and gem read left-to-right in the frame, which is the one row
          on this card that does not mirror. */}
      <div
        dir="ltr"
        aria-hidden
        className="absolute flex w-full items-center justify-center max-md:top-[26px] max-md:gap-1 md:top-[calc(var(--u)*38)] md:gap-[calc(var(--u)*6)]"
      >
        <span className="font-semibold text-black max-md:text-[17px] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*30)]">
          {num(Math.round(pct))}
        </span>
        <img
          src={diamondSrc}
          alt=""
          className="select-none max-md:size-[22px] md:size-[calc(var(--u)*30)]"
        />
      </div>

      <p
        aria-hidden
        className="absolute w-full text-center text-[#969696] max-md:top-[56px] max-md:text-[11px] md:top-[calc(var(--u)*69)] md:text-[length:calc(var(--u)*14)] md:leading-[calc(var(--u)*30)]"
      >
        المعدل
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Section headings and tiles
   ------------------------------------------------------------------------- */

function SectionHeading({
  text,
  top,
  left,
  centre,
  end,
}: {
  text: string;
  top: number;
  /** The heading's own x - a centre, an inline-end edge, or a start. */
  left: number;
  centre?: boolean;
  end?: boolean;
}) {
  return (
    <h2
      className={cn(
        "font-semibold text-black max-md:text-start max-md:text-[17px] md:absolute md:text-[length:calc(var(--u)*32)] md:leading-[calc(var(--u)*21)] md:whitespace-nowrap",
        centre && "md:-translate-x-1/2 md:text-center",
        end && "md:-translate-x-full md:text-right",
      )}
      style={{ left: u(left), top: u(top) }}
    >
      {text}
    </h2>
  );
}

function StatTile({
  slot,
  value,
}: {
  slot: (typeof STAT_SLOTS)[number];
  value: string;
}) {
  /* Never `relative` below md. The frame coordinates in the inline style stay
     in the attribute at every width, and `relative` would honour them -
     throwing each tile a quarter of the artboard clear of its own grid cell.
     Static is what discards them; `md:absolute` re-arms them, and is its own
     containing block for the children below. The rating tiles are the same. */
  return (
    <article
      className="border-[#c0c0c0] bg-white max-md:flex max-md:items-center max-md:gap-2 max-md:rounded-xl max-md:border max-md:p-3 md:absolute md:h-[calc(var(--u)*103)] md:w-[calc(var(--u)*253.907)] md:rounded-[calc(var(--u)*15.969)] md:border-[length:calc(var(--u)*1.597)]"
      style={
        {
          left: u(slot.left),
          top: u(slot.top),
          "--accent": slot.accent,
          "--icon-w": u(slot.iconW),
          "--icon-h": u(slot.iconH),
          boxShadow: `0 ${u(7.984)} 0 0 var(--accent)`,
        } as React.CSSProperties
      }
    >
      {/* Below md the tile is a flow row, so the frame's icon coordinates go
          with it and the art simply leads the text. Its artboard size travels
          as a custom property rather than an inline width, which would apply
          at every width and outrank the phone's own. */}
      <img
        src={slot.icon}
        alt=""
        className="shrink-0 object-contain select-none max-md:size-7 md:absolute md:h-[var(--icon-h)] md:w-[var(--icon-w)]"
        style={{
          left: u(slot.iconLeft - slot.left),
          top: u(slot.iconTop - slot.top),
        }}
      />

      <div className="max-md:min-w-0 md:contents">
        <p
          className="text-black max-md:truncate max-md:text-[15px] max-md:font-medium md:absolute md:text-[length:var(--value-size)] md:leading-[calc(var(--u)*21)] md:font-[number:var(--value-weight)] md:whitespace-nowrap"
          style={
            {
              left: u(slot.textLeft - slot.left),
              top: u(slot.valueTop - slot.top),
              "--value-size": u(slot.valueSize),
              "--value-weight": slot.valueWeight,
            } as React.CSSProperties
          }
        >
          {value}
        </p>
        {/* Wraps on the phone. `إجمالي نقاط الخبرة` does not fit one 320-wide
            half-column, and an ellipsis on the only word that says what the
            figure above it means is worse than a second line. */}
        <p
          className="font-normal text-black max-md:text-[11px] max-md:leading-tight md:absolute md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)] md:whitespace-nowrap"
          style={{
            left: u(slot.textLeft - slot.left),
            top: u(slot.labelTop - slot.top),
          }}
        >
          {slot.label}
        </p>
      </div>
    </article>
  );
}

function RatingTile({
  slot,
  value,
}: {
  slot: (typeof RATING_SLOTS)[number];
  value: number;
}) {
  const pct = Math.round(Math.max(0, Math.min(100, value)));
  const detail = "detail" in slot ? slot.detail : undefined;

  return (
    <article
      className={cn(
        "border-[#c0c0c0] max-md:flex max-md:flex-col max-md:gap-2 max-md:rounded-xl max-md:border max-md:p-3 md:absolute md:h-[calc(var(--u)*177)] md:w-[calc(var(--u)*254)] md:rounded-[calc(var(--u)*15.969)] md:border-[length:calc(var(--u)*1.597)] md:shadow-[0_calc(var(--u)*2)_calc(var(--u)*4)_0_#a9a9a9]",
        "filled" in slot && slot.filled ? "bg-[#c5daff]" : "bg-white",
      )}
      style={
        {
          left: u(slot.left),
          top: u(642),
          /* The one title the frame boxes to a width. Carried as a property
             read only at `md`, so the phone column is not squeezed to 226
             artboard units - 50px at 320. */
          "--title-w": "titleWidth" in slot ? u(slot.titleWidth) : undefined,
        } as React.CSSProperties
      }
    >
      <div
        /* `max-content`, not `auto`. An absolutely positioned box with `auto`
           shrinks to fit *the space left in its containing block* - and these
           start near the card's inline-end edge, so `تقييم اكاديمي` was being
           given about 21px to lay out in and wrapped its caption down over the
           progress bar. `max-content` sizes to the longest line instead, which
           is what the frame's own `whitespace-nowrap` does on three of these
           four. The fourth, `تقييم دراسي`, sets `--title-w` to the frame's 226
           and so still wraps to the two lines the frame draws. */
        className="text-black max-md:min-w-0 md:absolute md:w-[var(--title-w,max-content)] md:-translate-x-full md:text-right"
        style={{
          left: u(slot.titleLeft - slot.left),
          top: u(672 - 642),
        }}
      >
        <p className="font-semibold max-md:truncate max-md:text-[14px] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*30)]">
          {slot.title}
        </p>
        {detail ? (
          <p className="font-normal text-[#969696] max-md:text-[11px] md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*30)]">
            {detail}
          </p>
        ) : null}
      </div>

      <div className="max-md:flex max-md:items-center max-md:gap-2 md:contents">
        <ProgressBar
          value={pct}
          className="bg-[#c5daff] max-md:h-2 max-md:flex-1 md:absolute md:h-[var(--bar-h)] md:w-[calc(var(--u)*150)]"
          barClassName="bg-[#1684ff]"
          style={
            {
              left: u(slot.barLeft - slot.left),
              top: u(slot.barTop - 642),
              "--bar-h": u(slot.barHeight),
            } as React.CSSProperties
          }
        />
        <p
          className="font-semibold text-[#1684ff] max-md:text-[12px] md:absolute md:-translate-x-1/2 md:text-center md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*21)] md:whitespace-nowrap"
          style={{
            left: u(slot.pctLeft - slot.left),
            top: u(slot.pctTop - 642),
          }}
        >
          {`${num(pct)}%`}
        </p>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------
   The weekly chart - 2252:1913, a 1240x465 card at (100, 1045).
   ------------------------------------------------------------------------- */

function WeeklyChart({
  points,
  totalXp,
}: {
  points: { day: string; date: string; xp: number }[];
  totalXp: number;
}) {
  const data = points.map((point) => ({
    label: displayDay(point.day),
    value: point.xp,
  }));

  return (
    <section
      className="border-[#c0c0c0] bg-white max-md:rounded-xl max-md:border max-md:p-3 md:absolute md:h-[calc(var(--u)*465)] md:w-[calc(var(--u)*1240)] md:rounded-[calc(var(--u)*15.969)] md:border-[length:calc(var(--u)*1.597)] md:px-[calc(var(--u)*20)] md:pt-[calc(var(--u)*60)] md:shadow-[0_calc(var(--u)*2)_calc(var(--u)*4)_0_#a9a9a9]"
      style={{ left: u(100), top: u(945) }}
    >
      {/* Legend: the green dot sits to the right of its text in the frame,
          which is the RTL order, so the row needs no direction of its own.
          Pinned by its inline-start edge - the dot's own x, 743.95 inside the
          card - so the dot stays where the frame put it and the reading grows
          leftwards behind it, whatever the XP figure is. */}
      <p className="flex items-center justify-center gap-2 font-normal text-black max-md:mb-1 max-md:text-[12px] md:absolute md:-translate-x-full md:gap-[calc(var(--u)*10)] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*21)] md:whitespace-nowrap"
        style={{ left: u(743.95), top: u(31) }}
      >
        <span
          aria-hidden
          className="shrink-0 rounded-full bg-[#1dbf90] max-md:size-2.5 md:size-[calc(var(--u)*20)]"
        />
        {`انت (${num(totalXp)} XP)`}
      </p>

      {data.length ? (
        <div className="se-chart-ticks max-md:h-[200px] md:h-[calc(var(--u)*390)]">
          {/* Straight segments, a ruled category axis, and a marker on the
              most recent day only - all four are what `2252:1913` draws and
              none of them is the shared chart's default. Its colours and
              stroke weights come from `.se-chart-ticks`. */}
          <TrendChart
            data={data}
            axisDirection="rtl"
            height="100%"
            color="#1dbf90"
            lineType="linear"
            dots="last"
            dotRadius={7}
            xAxisLine
            /* The frame stands its value labels 44 clear of the plot's right
               edge and drops the day labels 17 below the rule. Recharts sizes
               that gutter in JS, so these are px at the artboard's own 1024
               cap - the width this portal is actually drawn at. */
            axisSpacing={{ yWidth: 56, yTickMargin: 24, xHeight: 40, xTickMargin: 12 }}
            formatValue={(v) => num(v)}
          />
        </div>
      ) : (
        <EmptyState
          className="max-md:py-6 md:py-[calc(var(--u)*110)]"
          message="لا توجد نقاط خبرة مسجلة هذا الأسبوع"
        />
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------
   Badges - 2250:1874, a 1240x191 card at (100, 1610) holding 528x129 items.
   ------------------------------------------------------------------------- */

function Badges({
  badges,
}: {
  badges: {
    id?: number;
    name: string;
    description: string;
    imageUrl: string;
    earnedAt: string;
  }[];
}) {
  return (
    <section
      className="border-[#bfbfbf] bg-white max-md:rounded-2xl max-md:border max-md:p-3 max-md:shadow-[0_2px_0_0_rgba(0,0,0,0.25)] md:absolute md:h-[var(--se-badges-height)] md:w-[calc(var(--u)*1240)] md:rounded-[calc(var(--u)*16.591)] md:border md:shadow-[0_calc(var(--u)*2)_0_0_rgba(0,0,0,0.25)]"
      style={
        {
          left: u(100),
          top: u(BADGES_TOP),
          /* The same figure the page sized itself from, so the card and the
             space reserved for it cannot disagree. */
          "--se-badges-height": u(badgesCardHeight(badges.length)),
        } as React.CSSProperties
      }
    >
      {badges.length ? (
        /* The frame draws one badge, at its own x inside the card. A student
           with several gets the same tile repeated on the frame's grid rather
           than one tile stretched, so the row reads the same at one or four. */
        <ul className="flex flex-wrap justify-start max-md:flex-col max-md:gap-2 md:gap-[calc(var(--u)*20)] md:px-[calc(var(--u)*20)] md:py-[calc(var(--u)*28)] md:content-start">
          {/* 28 above and below, 20 either side: what the frame leaves around
              its single 528-wide badge inside the 1240 card. */}
          {badges.map((badge, i) => (
            <li
              key={badge.id ?? i}
              /* The frame's own metrics: the medal 20 down from the top with
                 24 of inline-start beside it, 30 to the text, and the two
                 lines on 21-unit leading 26 apart - both right-aligned to the
                 same edge, which is why the block is `text-start` rather than
                 each line placed on its own x. */
              className="flex border-[#bfbfbf] bg-white max-md:items-center max-md:gap-3 max-md:rounded-xl max-md:border max-md:p-3 md:h-[calc(var(--u)*129)] md:w-[calc(var(--u)*528)] md:items-start md:gap-[calc(var(--u)*30)] md:rounded-[calc(var(--u)*16.591)] md:border md:pe-[calc(var(--u)*24)] md:ps-[calc(var(--u)*24)] md:pt-[calc(var(--u)*20)] md:shadow-[0_calc(var(--u)*2)_0_0_rgba(0,0,0,0.25)]"
            >
              <img
                src={badge.imageUrl || badgeDefaultSrc}
                alt=""
                className="shrink-0 object-contain select-none max-md:size-12 md:size-[calc(var(--u)*95)]"
                onError={(event) => {
                  event.currentTarget.src = badgeDefaultSrc;
                }}
              />
              <div className="min-w-0 flex-1 text-start md:pt-[calc(var(--u)*14)]">
                <p className="font-semibold text-black max-md:text-[14px] md:text-[length:calc(var(--u)*32)] md:leading-[calc(var(--u)*21)]">
                  {badge.name}
                </p>
                {badge.description ? (
                  <p className="font-medium text-black max-md:text-[12px] md:mt-[calc(var(--u)*26)] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*21)]">
                    {badge.description}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          className="max-md:py-6 md:py-[calc(var(--u)*50)]"
          message="لم تحصل على أي شارات بعد. أكمل دروسك لتبدأ في جمعها."
        />
      )}
    </section>
  );
}

/**
 * The loading state.
 *
 * Sized to the bands it replaces rather than to a generic column, so the page
 * does not jump when the dashboard lands.
 */
function ProfileSkeleton() {
  return (
    <div
      aria-busy="true"
      className="flex w-full flex-col max-md:gap-5 md:absolute md:inset-x-[calc(var(--u)*100)] md:gap-[calc(var(--u)*40)]"
      style={{ top: u(40) }}
    >
      <Skeleton className="w-full max-md:h-40 md:h-[calc(var(--u)*272)] md:rounded-[calc(var(--u)*16.591)]" />
      <div className="grid grid-cols-2 md:grid-cols-4 md:gap-[calc(var(--u)*75)] max-md:gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton
            key={i}
            className="max-md:h-16 md:h-[calc(var(--u)*103)] md:rounded-[calc(var(--u)*15.969)]"
          />
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 md:gap-[calc(var(--u)*75)] max-md:gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton
            key={i}
            className="max-md:h-24 md:h-[calc(var(--u)*177)] md:rounded-[calc(var(--u)*15.969)]"
          />
        ))}
      </div>
      <Skeleton className="w-full max-md:h-52 md:h-[calc(var(--u)*465)] md:rounded-[calc(var(--u)*15.969)]" />
    </div>
  );
}
