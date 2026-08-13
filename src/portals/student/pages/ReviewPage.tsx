import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { u } from "@/portals/student/unit";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { queryFailure } from "@/lib/query-failure";
import { useLearningPath, useRevisionLists } from "@/hooks/api/useStudent";
import { courseAccent, studentCourses } from "@/portals/student/courses";
import { ListActionsMenu } from "@/portals/student/components/ListActionsMenu";
import { formatNumber } from "@/lib/format";
import sortSrc from "@/assets/student/sort-arrows.svg";
import cover1 from "@/assets/student/list-cover-1.webp";
import cover2 from "@/assets/student/list-cover-2.webp";

/**
 * The مراجعة tab (`2123:784`, "مراجعة 1").
 *
 * Not to be confused with the flashcard deck, which the file also names
 * `مراجعة`: this is the tab's destination, the deck is a full-screen flow off
 * `/student/review/cards`.
 *
 * The bar above this page is the titled `nav` variant rather than the score
 * row; that lives in `StudentChrome`, so the header stays shared.
 *
 * From `md` up everything sits at the frame's own coordinates, minus the 100px
 * bar. The frame is not regular and is not tidied up: the four subject cards
 * carry four different accent colours beneath them and, oddly, two different
 * type weights - `تكنولوجيا` and `رياضيات` are Medium where `English` and
 * `لغة عربية` are SemiBold - and both runs of copy in a list card are
 * right-aligned to 1176 rather than to the card's own edge.
 *
 * Below `md` the same DOM reflows into the portal's phone column, on the
 * sizing the assignments and leaderboard pages use. The split works because
 * positions are inline styles - they stop applying the moment an element goes
 * static - while every breakpoint-dependent size lives in `max-md:`/`md:`
 * classes, and the grouping wrappers are `md:contents` so at frame size the
 * children keep anchoring to the page.
 *
 * **Where the two headings lead.** The frame's row is four subject cards, and a
 * subject here is a course: each card opens that course by its real
 * `subjectId`, and "رؤية الكل" opens the full list of courses rather than a
 * lesson list.
 */
const LIST_COVERS = [cover1, cover2];

const LIST_TEXT_END = 1176;

const num = (n: number) => formatNumber(n, "arabic");

export default function StudentReviewPage() {
  /* Two sources: the courses a student can revise come from the learning path,
     and the word lists are their own endpoint. The API has no notion of a
     *downloaded* lesson, so the top row lists the courses on the path. */
  const path = useLearningPath();
  const lists = useRevisionLists();

  /* Ordering lists the student already has needs no endpoint, so the control
     toggles between the order the API returned and A-Z by name. */
  const [alphabetical, setAlphabetical] = useState(false);
  const shownLists = useMemo(() => {
    const rows = lists.data?.lists ?? [];
    return (
      alphabetical
        ? [...rows].sort((a, b) =>
            (a.name ?? "").localeCompare(b.name ?? "", "ar"),
          )
        : rows
    ).slice(0, 2);
  }, [lists.data, alphabetical]);

  /* Distinct subjects, in path order, identified by their real backend id -
     the same derivation the courses screen uses, off the same cache entry. */
  const courses = studentCourses(path.data);

  /* Both sources feed the same screen, so a failure in either one leaves it
     looking like an empty account. Neither section owns a boundary of its own,
     so the failure is reported once here - silently rendering nothing would
     tell the student they have no lists when in fact nothing loaded. */
  const failure = queryFailure(path) ?? queryFailure(lists);
  if (failure) {
    return (
      <div className="se-page">
        <ErrorState
          message={failure.message}
          onRetry={
            failure.isTransient
              ? () => {
                  void path.refetch();
                  void lists.refetch();
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className="relative w-full max-md:flex max-md:flex-col max-md:gap-4 max-md:px-4 max-md:py-5 md:h-[calc(var(--u)*784)]">
      <div className="max-md:flex max-md:items-center max-md:justify-between md:contents">
        <h2
          className="text-start font-semibold whitespace-nowrap text-black max-md:text-[15px] md:absolute md:text-[length:calc(var(--u)*32)] md:leading-[calc(var(--u)*21)]"
          style={{ right: u(100), top: u(50) }}
        >
          الدروس المحملة
        </h2>

        {/* Every course, not one of them. */}
        <Link
          to="/student/review/courses"
          className="se-hit focus-visible:ring-ring rounded-xs font-medium whitespace-nowrap text-[#1684ff] outline-none focus-visible:ring-2 max-md:text-[13px] md:absolute md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)]"
          style={{ left: u(100), top: u(50) }}
        >
          رؤية الكل
        </Link>
      </div>

      {/* One centred row, at both sizes.
          Normal RTL order, so the first course sits at the **right**: this was
          `flex-row-reverse`, which under RTL starts the list at the left edge,
          so the courses ran backwards against the reading direction and the
          first one on the path appeared last.

          Centred rather than placed on the frame's own x. The frame steps the
          four cards from 202 by 284, which leaves 202 of margin on the right
          and 132 on the left - visibly off-centre, and worse with fewer than
          four courses, where the row stranded itself against one edge. The row
          is a flex box that centres instead, keeping the frame's card size and
          its 30.093 gap (284 pitch less the 253.907 card). */}
      <div
        className="flex gap-2 md:absolute md:inset-x-0 md:justify-center md:gap-[calc(var(--u)*30.093)]"
        style={{ top: u(134) }}
      >
        {path.isPending
          ? Array.from({ length: 4 }).map((_, i) => (
              <Skeleton
                key={i}
                aria-hidden
                className="max-md:h-12 max-md:min-w-0 max-md:flex-1 max-md:rounded-[10px] md:h-[calc(var(--u)*103)] md:w-[calc(var(--u)*253.907)] md:rounded-[calc(var(--u)*15.969)]"
              />
            ))
          : courses.slice(0, 4).map((course, i) => {
              const { accent, weight } = courseAccent(i);
              return (
                <Link
                  key={course.subjectId}
                  /* The course itself, by its backend id. */
                  to={`/student/review/courses/${course.subjectId}`}
                  /* `leading-[1.45]`, not the frame's 21-unit leading. The
                     label truncates, and `truncate` is `overflow: hidden`, so
                     the line box is a clip: 21 units of leading under 24 units
                     of type is a 14.93px box around 18.09px of Arabic ink at
                     1440, which shaves ~1.6px off the bottom - exactly where
                     the dots under ي and ب sit, so "الرياضيات" read as
                     "الرياضات". 1.45 clears the font's own 1.406em ascent plus
                     descent. Nothing moves: the label is centred in a card of
                     fixed height, so a taller line box only stops cutting. */
                  className="se-liftable focus-visible:ring-ring flex items-center justify-center border-[#c0c0c0] bg-white whitespace-nowrap text-black outline-none focus-visible:ring-2 max-md:h-12 max-md:min-w-0 max-md:flex-1 max-md:rounded-[10px] max-md:border max-md:px-2 max-md:text-[13px] max-md:shadow-[0_4px_0_0_var(--accent)] md:h-[calc(var(--u)*103)] md:w-[calc(var(--u)*253.907)] md:rounded-[calc(var(--u)*15.969)] md:border-[length:calc(var(--u)*1.597)] md:px-[calc(var(--u)*12)] md:text-[length:calc(var(--u)*24)] md:leading-[1.45] md:shadow-[0_calc(var(--u)*7.984)_0_0_var(--accent)]"
                  style={
                    {
                      "--accent": accent,
                      fontWeight: weight,
                    } as React.CSSProperties
                  }
                >
                  <span className="min-w-0 truncate">
                    {course.subjectName || `مادة ${num(course.subjectId)}`}
                  </span>
                </Link>
              );
            })}
      </div>

      {/* An account with no learning path has no courses. It says so rather
          than leaving the row blank - and never falls back to a course. */}
      {!path.isPending && courses.length === 0 ? (
        <div
          className="max-md:py-2 md:absolute"
          style={{ left: u(100), top: u(134), width: u(1240) }}
        >
          <EmptyState message="لا توجد مساقات متاحة لحسابك بعد" />
        </div>
      ) : null}

      <div className="max-md:mt-2 max-md:flex max-md:items-center max-md:justify-between md:contents">
        <h2
          className="text-start font-semibold whitespace-nowrap text-black max-md:text-[15px] md:absolute md:text-[length:calc(var(--u)*32)] md:leading-[calc(var(--u)*21)]"
          style={{ right: u(100), top: u(337) }}
        >
          قائمة الكلمات الخاصة بي
        </h2>

        <span className="max-md:flex max-md:items-center max-md:gap-1.5 md:contents">
          <button
            type="button"
            aria-pressed={alphabetical}
            onClick={() => setAlphabetical((on) => !on)}
            className="se-hit focus-visible:ring-ring rounded-xs font-medium whitespace-nowrap text-[#1684ff] outline-none focus-visible:ring-2 max-md:text-[13px] md:absolute md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)]"
            style={{ left: u(125), top: u(337) }}
          >
            تصنيف
          </button>
          <img
            src={sortSrc}
            alt=""
            aria-hidden
            className="select-none max-md:h-4 max-md:w-3.5 md:absolute md:h-[calc(var(--u)*16)] md:w-[calc(var(--u)*14)]"
            style={{ left: u(100), top: u(340) }}
          />
        </span>
      </div>

      {lists.isPending ? (
        <div
          className="flex flex-col gap-4 max-md:mt-1 md:absolute"
          aria-hidden
          style={{ left: u(100), top: u(408), width: u(1240) }}
        >
          <Skeleton className="h-20 rounded-[10px] md:h-[calc(var(--u)*128)]" />
          <Skeleton className="h-20 rounded-[10px] md:h-[calc(var(--u)*128)]" />
        </div>
      ) : null}

      {lists.data && lists.data.lists.length === 0 ? (
        <div
          className="max-md:py-4 md:absolute"
          style={{ left: u(100), top: u(408), width: u(1240) }}
        >
          <EmptyState message="لم تنشئ أي قائمة كلمات بعد" />
        </div>
      ) : null}

      {shownLists.map((list, i) => (
        <div
          key={list.listId}
          className="max-md:relative max-md:flex max-md:items-center max-md:gap-3 max-md:rounded-[10px] max-md:border-2 max-md:border-[#c0c0c0] max-md:bg-white max-md:p-3 max-md:shadow-[0_3px_2px_0_rgba(0,0,0,0.25)] md:contents"
        >
          <div
            aria-hidden
            className="hidden border-[#c0c0c0] bg-white md:absolute md:block md:h-[calc(var(--u)*128)] md:w-[calc(var(--u)*1240)] md:rounded-[calc(var(--u)*10)] md:border-[length:calc(var(--u)*2)] md:shadow-[0_calc(var(--u)*5)_calc(var(--u)*3)_0_rgba(0,0,0,0.25)]"
            style={{ left: u(100), top: u(408 + i * 208) }}
          />

          <Link
            to={`/student/review/lists/${list.listId}`}
            aria-label={list.name}
            className="focus-visible:ring-ring overflow-hidden border-[#1684ff] outline-none focus-visible:ring-2 max-md:size-14 max-md:shrink-0 max-md:rounded-[7px] max-md:border-2 md:absolute md:size-[calc(var(--u)*73)] md:rounded-[calc(var(--u)*7.3)] md:border-[length:calc(var(--u)*2.19)] md:shadow-[0_calc(var(--u)*2.92)_calc(var(--u)*2.92)_0_rgba(0,0,0,0.25)]"
            style={{ left: u(1225), top: u(408 + i * 208 + 28) }}
          >
            <img
              src={list.imageUrl || LIST_COVERS[i % LIST_COVERS.length]}
              alt=""
              className="size-full object-cover select-none"
            />
          </Link>

          <div className="max-md:min-w-0 max-md:flex-1 md:contents">
            <p
              className="font-semibold whitespace-nowrap text-black max-md:truncate max-md:text-[14px] md:absolute md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*21)]"
              style={{
                right: `calc(100% - ${u(LIST_TEXT_END)})`,
                top: u(408 + i * 208 + 31),
              }}
            >
              {list.name}
            </p>

            <p
              className="font-semibold whitespace-nowrap text-[#737373] max-md:mt-1 max-md:truncate max-md:text-[12px] md:absolute md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)]"
              style={{
                right: `calc(100% - ${u(LIST_TEXT_END)})`,
                top: u(408 + i * 208 + 73),
              }}
            >
              {list.description}
            </p>
          </div>

          {/* The three dots open the card's own menu. `static` below `md`, not
              `relative`: the frame coordinates below are still there, and
              `relative` would honour them - throwing the kebab ~200px clear of
              its own card. Static is what discards them. */}
          <ListActionsMenu
            list={list}
            className="focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2 max-md:static max-md:flex max-md:h-5 max-md:w-4 max-md:shrink-0 max-md:items-center max-md:justify-center md:absolute md:h-[calc(var(--u)*20)] md:w-[calc(var(--u)*2)]"
            style={{ left: u(152), top: u(408 + i * 208 + 54) }}
          />
        </div>
      ))}
    </div>
  );
}
