import { Link, useParams } from "react-router-dom";
import { EmptyState } from "@/components/data/EmptyState";
import { Icon } from "@/components/icons";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningPath, useRevisionCards } from "@/hooks/api/useStudent";
import {
  courseAccent,
  courseLessons,
  studentCourses,
} from "@/portals/student/courses";
import { IS_LOCAL_LEARNING } from "@/portals/student/learning/repository";
import type { LearningPathNode } from "@/api/types/student";
import type { ApiError } from "@/api/interceptors/error";
import { formatNumber } from "@/lib/format";
import { u } from "@/portals/student/unit";
import nodeLock from "@/assets/student/node-lock-a.svg";

/**
 * One course's content (`2387:1321`, "الدروس المحملة").
 *
 * Reached by choosing a course on `/student/review/courses`, and scoped to that
 * course's real `subjectId` from the route - never to a display name, and never
 * to whichever subject came first on the path.
 *
 * This frame draws **no top bar**: the content starts at y 0 with a bare back
 * chevron at 1339/40 where the bar would otherwise be, so the shared header
 * stands down for this route (see `HEADERLESS` in `StudentChrome`).
 *
 * The lessons come from `/api/StudentDashboard/learning-path`, filtered to this
 * subject. The frame groups them under dated headings, but nothing in the API
 * dates a lesson, so they group under the chapter each one belongs to - which
 * the path does report. The course's revision cards are that same course's own
 * `/api/StudentRevision/cards?subjectId=`, and close the list on their own row.
 *
 * **The row glyphs are not the frame's.** The frame draws a monitor beside each
 * title and a download arrow as the control, and neither is true of this
 * product: a lesson is text and exercises, never a video, and there is no
 * offline-download concept anywhere in the API - no download URL, no
 * held/not-held state. So the monitor is the project's `lessons` document icon.
 *
 * The frame also draws *two* controls - a pause disc for a lesson under way and
 * a download arrow for one not started - for what is the same action either
 * way: open the lesson. They are one play control here, and only the label
 * separates continuing from starting. A locked lesson keeps its padlock and
 * stays a plain indicator rather than a control, because it cannot be opened.
 *
 * The frame has no phone treatment of its own, so below `md` the same DOM
 * reflows into the portal's phone column the way the review tab's does:
 * `md:contents` wrappers, sizes in breakpoint classes, and the frame's
 * coordinates carried as custom properties so they simply stop resolving when
 * the element is no longer positioned.
 */
const num = (n: number) => formatNumber(n, "arabic");

/* Frame pitch: a heading at 253 with its first row 39 below, and the next
   heading 30 under the row's 81. */
const FIRST_LABEL = 253;
const LABEL_TO_ROW = 39;
const ROW_HEIGHT = 81;
const ROW_TO_LABEL = 30;

/**
 * The row's inner gutter, matched on both sides.
 *
 * A row card runs 111 to 1340. The frame puts its glyph at 1317, which with a
 * 24 icon ends at 1341 - a pixel *past* the card's own right border, so the
 * icon sat on the outline rather than inside it. The control on the other side
 * is inset 37 from the card's left edge, so the glyph takes the same 37 from
 * the right edge and the title is pulled in to clear it.
 */
const ROW_GUTTER = 37;
const ROW_LEFT = 111;
const ROW_WIDTH = 1229;
const ROW_ICON = 24;
/** 1340 − 37 − 24. */
const ROW_ICON_LEFT = ROW_LEFT + ROW_WIDTH - ROW_GUTTER - ROW_ICON;

/** Every row's title is right-aligned inside the glyph, not to the card edge. */
const ROW_TEXT_END = ROW_ICON_LEFT - 24;

export default function StudentCoursePage() {
  const { subjectId } = useParams();
  /* The id is whatever the URL carries. A non-numeric or unknown one is a
     course this student does not have, and is reported as such below - it must
     never quietly fall through to another course's content. */
  const wanted = Number(subjectId);
  const valid = Number.isFinite(wanted);

  const path = useLearningPath();

  /**
   * Whether this screen has a revision deck to offer at all.
   *
   * Not while the Learning screens run on the local demo catalogue:
   * `/api/StudentRevision/cards` is the real backend and has never heard of
   * demo subject ids, so the request 400s and the failure panel lands under
   * the lessons. Passing `undefined` did not hold it back - to that hook an
   * absent `subjectId` means "the whole account's deck", which is a real
   * request - so the query is switched off explicitly and the row is not
   * rendered. The deck itself is untouched and still opens from the review
   * tab, against real subjects.
   */
  const showCards = !IS_LOCAL_LEARNING;

  /* Keyed by this subject, so switching courses re-requests rather than
     re-rendering the previous course's cards. Held back until the id is real,
     so a bad URL sends no request at all. */
  const cards = useRevisionCards(valid ? wanted : undefined, showCards);

  const courses = studentCourses(path.data);
  const index = valid
    ? courses.findIndex((course) => course.subjectId === wanted)
    : -1;
  const course = index === -1 ? undefined : courses[index];
  const lessons = course ? courseLessons(path.data, course.subjectId) : [];

  const failure = queryFailure(path);

  return (
    <div className="relative w-full max-md:flex max-md:flex-col max-md:gap-4 max-md:px-4 max-md:py-5 md:min-h-[calc(var(--u)*884)]">
      <div className="max-md:flex max-md:items-center max-md:justify-between max-md:gap-3 md:contents">
        {/* The back control, as a *logical* chevron.
            The exported `back-chevron.svg` is a fixed left-pointing glyph, and
            the frame places it at the right-hand edge - so under RTL it pointed
            away from where "back" actually goes. `chevronStart` is in the
            project's `DIRECTIONAL` set, so it mirrors with the document and
            points at the inline-start edge in both directions. */}
        <Link
          to="/student/review/courses"
          aria-label="العودة للمساقات"
          className="se-hit focus-visible:ring-ring grid shrink-0 place-items-center rounded-xs text-black outline-none focus-visible:ring-2 max-md:size-8 md:absolute md:size-[calc(var(--u)*32)]"
          style={{ right: u(100), top: u(36) }}
        >
          {/* The box is the tap target, the glyph is smaller than it - same
              proportions as the courses grid, so the two screens' back controls
              are the same control. */}
          <Icon
            name="chevronStart"
            className="max-md:size-[17px] md:size-[calc(var(--u)*22)]"
          />
        </Link>

        {/* The course this content belongs to, on its own accent rule - the
            selected one, not the first on the path. Rendered even while the
            path loads so the screen never reads as another course's. */}
        <span
          /* `leading-[1.45]` rather than the frame's 21 units, matching the
             identical cards on the review row and the course grid: the name
             truncates, so its line box clips, and 21 units under 24 units of
             type cuts the marks below the Arabic baseline. Fixed card height
             and a centred label, so nothing moves. */
          className="flex items-center justify-center border-[#c0c0c0] bg-white text-center font-semibold whitespace-nowrap text-black max-md:h-12 max-md:min-w-0 max-md:flex-1 max-md:rounded-[10px] max-md:border max-md:px-3 max-md:text-[13px] max-md:shadow-[0_4px_0_0_var(--accent)] md:absolute md:h-[calc(var(--u)*103)] md:w-[calc(var(--u)*253.907)] md:rounded-[calc(var(--u)*15.969)] md:border-[length:calc(var(--u)*1.597)] md:px-[calc(var(--u)*12)] md:text-[length:calc(var(--u)*24)] md:leading-[1.45] md:shadow-[0_calc(var(--u)*7.984)_0_0_var(--accent)]"
          style={
            {
              "--accent": course ? courseAccent(index).accent : "#c0c0c0",
              left: u(1086),
              top: u(99),
            } as React.CSSProperties
          }
        >
          <span className="min-w-0 truncate">
            {course
              ? course.subjectName || `مادة ${num(course.subjectId)}`
              : "…"}
          </span>
        </span>
      </div>

      {path.isPending ? (
        <div
          className="flex flex-col gap-4 max-md:mt-2 md:absolute md:w-[calc(var(--u)*1229)]"
          role="status"
          aria-busy="true"
          style={{ left: u(111), top: u(FIRST_LABEL) }}
        >
          <span className="sr-only">جارٍ تحميل محتوى المادة…</span>
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-16 rounded-md md:h-[calc(var(--u)*81)]" />
          <Skeleton className="h-16 rounded-md md:h-[calc(var(--u)*81)]" />
        </div>
      ) : failure ? (
        <ErrorState
          message={failure.message}
          onRetry={failure.isTransient ? () => void path.refetch() : undefined}
          className="md:absolute md:inset-x-0"
          // Sits where the first heading would.
        />
      ) : !course ? (
        /* The URL names a course this account does not study. Naming it is the
           whole point - the screen this replaced answered this case with
           another subject's lessons. */
        <EmptyState
          className="md:absolute md:inset-x-0"
          message="لم يتم العثور على هذه المادة ضمن مساقاتك"
          action={
            <Link
              to="/student/review/courses"
              className="text-sm font-semibold text-[#1684ff] hover:underline"
            >
              العودة للمساقات
            </Link>
          }
        />
      ) : (
        <Body
          subjectId={course.subjectId}
          lessons={lessons}
          /* All three are inert when the deck is not on offer. A switched-off
             query reports `isPending` forever, which would otherwise hold the
             row in a loading state that never resolves. */
          cardsCount={showCards ? (cards.data?.cards.length ?? 0) : 0}
          cardsPending={showCards && cards.isPending}
          /* Reported, not swallowed. A failed deck used to render exactly like
             an empty one - and on a subject with no lessons yet that turned a
             500 into "لا يوجد محتوى في هذه المادة بعد", which tells the student
             the course is empty when the truth is the request failed. */
          cardsFailure={showCards ? queryFailure(cards) : null}
          onRetryCards={() => void cards.refetch()}
        />
      )}
    </div>
  );
}

function Body({
  subjectId,
  lessons,
  cardsCount,
  cardsPending,
  cardsFailure,
  onRetryCards,
}: {
  subjectId: number;
  lessons: LearningPathNode[];
  cardsCount: number;
  cardsPending: boolean;
  cardsFailure: ApiError | null;
  onRetryCards: () => void;
}) {
  /**
   * One group per chapter, in path order.
   *
   * `last &&` rather than `last?.chapter === …`. Optional chaining guards the
   * *read* and not the `last.items.push` that follows it, so on the first
   * lesson - when `last` is `undefined` - the comparison was `undefined ===
   * lesson.chapterNumber`. That is false for a numbered lesson and the bug
   * stayed hidden, but true for any lesson whose `chapterNumber` is missing,
   * and the next line then dereferenced `undefined` and took the whole page
   * down to the app's 500 screen.
   */
  const chapters: { chapter: number; items: LearningPathNode[] }[] = [];
  for (const lesson of lessons) {
    const last = chapters.at(-1);
    if (last && last.chapter === lesson.chapterNumber) last.items.push(lesson);
    else chapters.push({ chapter: lesson.chapterNumber, items: [lesson] });
  }

  /* The frame stacks these absolutely, so each row's own `top` is walked down
     the list rather than left to flow. Below `md` nothing is positioned and
     the same numbers simply stop resolving. */
  let cursor = FIRST_LABEL;

  const hasCards = !cardsPending && !cardsFailure && cardsCount > 0;

  /* Nothing to draw at all. Which of the two this is matters: an empty course
     is a fact about the account, a failed deck is a fact about the request, and
     only one of them is worth a retry button. */
  if (lessons.length === 0 && !hasCards) {
    return cardsFailure ? (
      <ErrorState
        className="md:absolute md:inset-x-0"
        message={cardsFailure.message}
        onRetry={cardsFailure.isTransient ? onRetryCards : undefined}
      />
    ) : (
      <EmptyState
        className="md:absolute md:inset-x-0"
        message="لا يوجد محتوى في هذه المادة بعد"
      />
    );
  }

  return (
    <>
      {chapters.map((group) => {
        const labelTop = cursor;
        cursor += LABEL_TO_ROW;

        return (
          <div
            key={group.chapter}
            className="max-md:flex max-md:flex-col max-md:gap-2 md:contents"
          >
            <h2
              className="text-start font-medium whitespace-nowrap text-[#1684ff] max-md:mt-1 max-md:text-[13px] md:absolute md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)]"
              style={{ right: u(100), top: u(labelTop) }}
            >
              {`الوحدة ${num(group.chapter)}`}
            </h2>

            {group.items.map((lesson) => {
              const top = cursor;
              cursor += ROW_HEIGHT + ROW_TO_LABEL;

              return (
                <LessonRow key={lesson.lessonId} lesson={lesson} top={top} />
              );
            })}
          </div>
        );
      })}

      {/* The course's own revision cards, on the frame's heading-and-row pitch.
          Silent when the deck is genuinely empty - offering a deck that would
          open on nothing is worse than not offering one - but a *failed* deck
          says so, because the student can retry that and cannot retry an empty
          course. */}
      {hasCards ? (
        <CardsRow
          subjectId={subjectId}
          count={cardsCount}
          labelTop={cursor}
          rowTop={cursor + LABEL_TO_ROW}
        />
      ) : cardsFailure ? (
        <div
          className="md:absolute md:w-[calc(var(--u)*1229)]"
          style={{ left: u(111), top: u(cursor) }}
        >
          <ErrorState
            message={cardsFailure.message}
            onRetry={cardsFailure.isTransient ? onRetryCards : undefined}
          />
        </div>
      ) : null}

      {/* Absolutely positioned rows contribute no height, so at frame size the
          page is given the length its content actually ran to. Below `md` the
          rows are in flow and this collapses. */}
      <div
        aria-hidden
        className="hidden md:block"
        style={{
          height: u(cursor + (hasCards ? LABEL_TO_ROW + ROW_HEIGHT : 0) + 60),
        }}
      />
    </>
  );
}

/**
 * One lesson.
 *
 * The row's own coordinates ride on `--x`/`--y` rather than on `left`/`top`
 * directly: the two controls have to stay a positioning context for the art
 * inside them at every width, and a `relative` element would otherwise honour
 * the frame's offsets on a phone and throw the control off its own card.
 */
function LessonRow({ lesson, top }: { lesson: LearningPathNode; top: number }) {
  const started = lesson.isCompleted || lesson.status === "InProgress";

  return (
    <div className="max-md:flex max-md:items-center max-md:gap-3 max-md:rounded-[10px] max-md:border max-md:border-[#bfbfbf] max-md:bg-white max-md:p-3 max-md:shadow-[0_2px_0_0_rgba(0,0,0,0.25)] md:contents">
      <div
        aria-hidden
        className="hidden bg-white md:absolute md:block md:h-[calc(var(--u)*81)] md:w-[calc(var(--u)*1229)] md:rounded-[calc(var(--u)*16.591)] md:border md:border-[#bfbfbf] md:shadow-[0_calc(var(--u)*2)_0_0_rgba(0,0,0,0.25)]"
        style={{ left: u(111), top: u(top) }}
      />

      {/* Phone order follows the frame read right-to-left: the screen glyph
          leads at 1317, the title ends at 1279, and the control closes the row
          at 146. Listed the other way round the control landed at the start
          and the row read as a mirror of the frame. */}
      {/* A document, not a screen.
          `lesson-screen.svg` is a monitor glyph - it read as "this lesson is a
          video", which is exactly what a lesson is not: it is text to read and
          exercises to answer. `lessons` is the project's own document icon and
          is what the rest of the app already uses for a lesson. */}
      <span
        aria-hidden
        className="grid shrink-0 place-items-center text-[#1684ff] max-md:size-5 md:absolute md:size-[calc(var(--u)*24)]"
        style={{ left: u(ROW_ICON_LEFT), top: u(top + 28) }}
      >
        <Icon name="lessons" className="size-full" />
      </span>

      <p
        className="text-start text-black max-md:min-w-0 max-md:flex-1 max-md:truncate max-md:text-[13px] md:absolute md:whitespace-nowrap md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)]"
        style={{
          right: `calc(100% - ${u(ROW_TEXT_END)})`,
          top: u(top + 30),
        }}
      >
        {lesson.title}
      </p>

      {/* A locked lesson is not a link.
          This row linked straight to `/student/lesson/{id}` whatever the path
          said, so a lesson the path draws with a padlock could be opened - and
          completed - from the review side. That is the one way round the
          sequencing the backend enforces, and there is no unlock endpoint to
          make it legitimate. The row still renders and still names the lesson;
          only the control changes. */}
      {lesson.isLocked ? (
        <span
          aria-label={`${lesson.title} - مقفل`}
          role="img"
          className="relative shrink-0 select-none max-md:size-6 md:absolute md:top-[var(--y)] md:left-[var(--x)] md:size-[calc(var(--u)*24)]"
          style={{ "--x": u(150), "--y": u(top + 29) } as React.CSSProperties}
        >
          <img src={nodeLock} alt="" className="size-full opacity-60" />
        </span>
      ) : (
        /* One control for every lesson that can be opened.
           The frame draws two - a pause disc for a lesson already under way and
           a download arrow for one not started - and this screen was rendering
           both. They said different things about an action that is identical in
           either case: open the lesson. So both collapse into a single play
           control, and only the label distinguishes continuing from starting. */
        <Link
          to={`/student/lesson/${lesson.lessonId}`}
          aria-label={`${started ? "متابعة" : "بدء"} ${lesson.title}`}
          className="focus-visible:ring-ring grid shrink-0 place-items-center rounded-full border-2 border-[#1684ff] text-[#1684ff] outline-none focus-visible:ring-2 max-md:size-8 md:absolute md:top-[var(--y)] md:left-[var(--x)] md:size-[calc(var(--u)*32)]"
          style={{ "--x": u(146), "--y": u(top + 25) } as React.CSSProperties}
        >
          {/* No `rtl:-scale-x-100` here. The shared icon set decides which
              glyphs mirror, and `play` is deliberately not one of them - a play
              mark reads as playback, not as a direction along the text. */}
          <Icon name="play" variant="Bold" className="size-1/2" />
        </Link>
      )}
    </div>
  );
}

function CardsRow({
  subjectId,
  count,
  labelTop,
  rowTop,
}: {
  subjectId: number;
  count: number;
  labelTop: number;
  rowTop: number;
}) {
  return (
    <div className="max-md:flex max-md:flex-col max-md:gap-2 md:contents">
      <h2
        className="text-start font-medium whitespace-nowrap text-[#1684ff] max-md:mt-1 max-md:text-[13px] md:absolute md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)]"
        style={{ right: u(100), top: u(labelTop) }}
      >
        بطاقات المراجعة
      </h2>

      {/* The deck is opened for *this* subject: the flow reads the id off the
          query string and asks the endpoint for that course's cards. */}
      <Link
        to={`/student/review/cards?subjectId=${subjectId}`}
        className="focus-visible:ring-ring flex items-center bg-white text-start text-black outline-none focus-visible:ring-2 max-md:rounded-[10px] max-md:border max-md:border-[#bfbfbf] max-md:p-3 max-md:text-[13px] max-md:shadow-[0_2px_0_0_rgba(0,0,0,0.25)] md:absolute md:h-[calc(var(--u)*81)] md:w-[calc(var(--u)*1229)] md:rounded-[calc(var(--u)*16.591)] md:border md:border-[#bfbfbf] md:px-[calc(var(--u)*60)] md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*21)] md:shadow-[0_calc(var(--u)*2)_0_0_rgba(0,0,0,0.25)]"
        style={{ left: u(111), top: u(rowTop) }}
      >
        {`${num(count)} من بطاقات المراجعة`}
      </Link>
    </div>
  );
}
