import { Link } from "react-router-dom";
import { u } from "@/portals/student/unit";
import { EmptyState } from "@/components/data/EmptyState";
import { Icon } from "@/components/icons";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import { courseAccent, studentCourses } from "@/portals/student/courses";
import { useLearningPath } from "@/hooks/api/useStudent";

/**
 * Every course the student studies - the destination of "رؤية الكل" on the
 * review tab.
 *
 * The tap lands on the courses themselves: a course is chosen before any
 * content is shown, rather than opening one subject's lessons on behalf of all
 * of them.
 *
 * This screen has no frame of its own, so it borrows rather than invents: the
 * cards are the review frame's own subject cards (`2123:784` - 253.907 x 103 on
 * a 15.969 radius, a 1.597 `#c0c0c0` hairline, and the accent carried as a
 * 7.984 bottom shadow), laid out on that frame's grid, and the bare back
 * chevron at 1339.51/40 is the downloads frame's (`2387:1321`), which is why
 * this route draws no top bar either.
 *
 * The review frame draws four cards in one row starting at x 202, spaced 284.
 * A student with more than four courses wraps onto further rows at the same
 * pitch; the frame's own row is unchanged for an account with four or fewer.
 *
 * **The grid is anchored from the right.** The frame gives each card a `left`,
 * which lays the courses out left-to-right - backwards in an Arabic UI, where
 * the first course belongs at the right-hand edge and the row should read
 * toward the left. The same offsets are applied as `right`, which mirrors the
 * grid: the first course leads, and a short row hugs the right rather than
 * stranding itself on the left.
 */
const GRID_LEFT = 202;
const GRID_TOP = 134;
const COL_PITCH = 284;
const COLUMNS = 4;
const CARD_HEIGHT = 103;
const ROW_PITCH = CARD_HEIGHT + 40;

const num = (n: number) => formatNumber(n, "arabic");

export default function StudentCoursesPage() {
  /* The same `["student", "learning-path"]` entry the review tab already
     filled, so arriving here fetches nothing: the courses are derived from it
     rather than asked for again. */
  const path = useLearningPath();
  const courses = studentCourses(path.data);

  const rows = Math.max(1, Math.ceil(courses.length / COLUMNS));
  const failure = queryFailure(path);

  return (
    <div className="relative w-full max-md:flex max-md:flex-col max-md:gap-4 max-md:px-4 max-md:py-5">
      {/* Height follows the number of rows, so a long list is not clipped by
          the frame's own 884. Below `md` the column flows and this is inert. */}
      <div
        aria-hidden
        className="hidden md:block"
        style={{ height: u(GRID_TOP + rows * ROW_PITCH + 60) }}
      />

      {/* On a phone this is a plain flex row and the control is a real item in
          it, not an absolutely placed one. `items-center` then aligns the
          chevron to the heading by construction - there is no offset to get
          wrong, which is what kept putting the mark above the text. The heading
          takes the remaining space and centres inside it, and a spacer the same
          width as the control balances the row so "centre" is the centre of the
          page rather than of what the chevron left over.

          `md:contents` hands all three back to the artboard at frame size,
          where the two visible ones return to their own coordinates. */}
      <div className="max-md:flex max-md:items-center max-md:gap-2 md:contents">
        {/* Same control and coordinates as the course screen's, and the same
            two corrections.

            The glyph is `chevronStart` rather than the exported
            `back-chevron.svg`: that file is a fixed left-pointing chevron, and
            the frame puts it at the right-hand edge, so under RTL it pointed
            away from where back actually goes. `chevronStart` is in the shared
            `DIRECTIONAL` set and mirrors with the document.

            The size is in classes, not an inline `width`/`height`. Those are
            plain dimensions, so they applied at every width - not just where
            this is `md:absolute` - and on a phone they collapsed the control to
            about 3x6px, far under any usable tap target. */}
        <Link
          to="/student/review"
          aria-label="العودة للمراجعة"
          /* Positioned only at frame size. On a phone it is an ordinary flex
             item, so every offset here is a `md:` class - an inline `right`
             or `top` would apply at both widths and drag it back out of the
             row. At frame size the box is 32 and its centre is the heading's:
             the heading sits at 50 on a 21 line, so its middle is 60.5, and
             60.5 - 16 is the 44 below. */
          className="se-hit focus-visible:ring-ring z-10 grid shrink-0 place-items-center rounded-xs text-black outline-none focus-visible:ring-2 max-md:size-8 md:absolute md:top-[calc(var(--u)*44)] md:right-[calc(var(--u)*100)] md:size-[calc(var(--u)*32)]"
        >
          {/* The box is the tap target, the glyph is smaller than it. Filling
              the whole 32 with the chevron drew a mark taller than the heading
              beside it, so the control read as the loudest thing in the row. */}
          <Icon
            name="chevronStart"
            className="max-md:size-[17px] md:size-[calc(var(--u)*22)]"
          />
        </Link>

        {/* Centred on the page. On a phone it takes the space between the
            control and the spacer, which are the same width, so its centre is
            the row's centre. At frame size it spans the artboard and centres on
            that - the control is out of flow there and cannot pull it off.

            `pointer-events-none` because at frame size `inset-x-0` makes this a
            **full-width** box that overlaps the back control, and it comes
            after that control in the DOM - so it was painted over the chevron
            and swallowed every click on it. The heading has nothing to click,
            so it stops taking the pointer at all; the control also takes a
            `z-10` so it stays painted above. */}
        <h2
          className="pointer-events-none text-center font-semibold text-black max-md:min-w-0 max-md:flex-1 max-md:text-[15px] md:absolute md:inset-x-0 md:text-[length:calc(var(--u)*32)] md:leading-[calc(var(--u)*21)]"
          style={{ top: u(50) }}
        >
          المساقات
        </h2>

        {/* Balances the control so the heading's centre is the page's. Phone
            only: at frame size nothing is in flow here. */}
        <span aria-hidden className="max-md:size-8 md:hidden" />
      </div>

      {path.isPending ? (
        <div
          className="max-md:grid max-md:grid-cols-2 max-md:gap-2 md:absolute md:flex md:gap-[calc(var(--u)*30)]"
          style={{ right: u(GRID_LEFT), top: u(GRID_TOP) }}
          aria-busy="true"
        >
          <span className="sr-only">جارٍ تحميل المساقات…</span>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton
              key={i}
              className="max-md:h-12 max-md:rounded-[10px] md:h-[calc(var(--u)*103)] md:w-[calc(var(--u)*253.907)] md:rounded-[calc(var(--u)*15.969)]"
            />
          ))}
        </div>
      ) : failure ? (
        <div className="md:absolute md:inset-x-0" style={{ top: u(GRID_TOP) }}>
          <ErrorState
            message={failure.message}
            onRetry={
              failure.isTransient ? () => void path.refetch() : undefined
            }
          />
        </div>
      ) : courses.length === 0 ? (
        <div className="md:absolute md:inset-x-0" style={{ top: u(GRID_TOP) }}>
          {/* No fallback to "whatever course came first" - an account with no
              path has no courses, and says so. */}
          <EmptyState message="لا توجد مساقات متاحة لحسابك بعد" />
        </div>
      ) : (
        /* At frame size each card anchors to its own coordinate, so the list
           is `md:contents`. Below `md` the same cards reflow into a two-up
           grid at the review frame's own phone size. */
        <ul className="max-md:grid max-md:grid-cols-2 max-md:gap-2 md:contents">
          {courses.map((course, i) => {
            const { accent, weight } = courseAccent(i);
            return (
              <li key={course.subjectId} className="md:contents">
                <Link
                  to={`/student/review/courses/${course.subjectId}`}
                  /* `leading-[1.45]` rather than the frame's 21 units, as on
                     the review row this grid is the "رؤية الكل" of: the label
                     truncates, so its line box clips, and 21 units under 24
                     units of type cuts the marks below the Arabic baseline.
                     The card's height is fixed and the label centred, so the
                     taller line box moves nothing. */
                  className="focus-visible:ring-ring flex items-center justify-center border-[#c0c0c0] bg-white text-black outline-none focus-visible:ring-2 max-md:h-12 max-md:w-full max-md:rounded-[10px] max-md:border max-md:px-2 max-md:text-[13px] max-md:shadow-[0_4px_0_0_var(--accent)] md:absolute md:h-[calc(var(--u)*103)] md:w-[calc(var(--u)*253.907)] md:rounded-[calc(var(--u)*15.969)] md:border-[length:calc(var(--u)*1.597)] md:px-[calc(var(--u)*12)] md:text-[length:calc(var(--u)*24)] md:leading-[1.45] md:shadow-[0_calc(var(--u)*7.984)_0_0_var(--accent)]"
                  style={
                    {
                      "--accent": accent,
                      right: u(GRID_LEFT + (i % COLUMNS) * COL_PITCH),
                      top: u(GRID_TOP + Math.floor(i / COLUMNS) * ROW_PITCH),
                      fontWeight: weight,
                    } as React.CSSProperties
                  }
                >
                  {/* A course whose lessons all carry an empty name still has
                      to be selectable, so the card falls back to its id rather
                      than rendering a blank tap target. */}
                  <span className="min-w-0 truncate">
                    {course.subjectName || `مادة ${num(course.subjectId)}`}
                  </span>
                  <span className="sr-only">
                    {` - ${num(course.lessonsCount)} من الدروس`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
