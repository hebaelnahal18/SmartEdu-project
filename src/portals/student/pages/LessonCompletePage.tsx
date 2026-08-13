import { Link, useParams } from "react-router-dom";
import { StudentStage } from "@/portals/student/components/StudentStage";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { Skeleton } from "@/components/ui/skeleton";
import { useLearningPath } from "@/hooks/api/useStudent";
import {
  chapterProgress,
  findLesson,
  nextLesson,
} from "@/portals/student/courses";
import { formatNumber } from "@/lib/format";
import { u } from "@/portals/student/unit";
import stageCompleteArt from "@/assets/student/stage-complete.webp";

/**
 * Lesson completion (`2084:834`, "اكتملت المرحلة").
 *
 * Reached after `POST /api/StudentDashboard/lessons/{id}/complete` has settled
 * and invalidated the path, so everything on it is read back from
 * `/api/StudentDashboard/learning-path` rather than passed through navigation
 * state - which is also what makes the URL survive a refresh and the back
 * button.
 *
 * The frame has no top bar and no tab bar, so it is routed outside
 * `StudentLayout` and renders its own stage.
 *
 * **What the figures mean.** The frame reports a percentage over "المرحلة" - a
 * stage - and the only grouping the API puts above a lesson besides the subject
 * is `chapterNumber`, which every path node carries. So a stage is a chapter,
 * and the percentage is that chapter's real completed-lesson count
 * (`chapterProgress`), not the account-wide `summary.learningProgress` the path
 * screens show.
 *
 * **What the copy does.** The frame's headline asserts the stage is finished
 * and that the next one has been unlocked. Both are only sometimes true - a
 * lesson can complete in the middle of its chapter, and the path can end - so
 * the two text slots keep the frame's placement, type and colour while saying
 * what the path actually reports. Announcing a finished chapter after the first
 * lesson of five would be a fabrication in the one place the student is being
 * told they have made progress.
 */

/** `chapterNumber` is a small ordinal in Arabic; past ten it reads as a figure. */
const STAGE_ORDINALS = [
  "الأولى",
  "الثانية",
  "الثالثة",
  "الرابعة",
  "الخامسة",
  "السادسة",
  "السابعة",
  "الثامنة",
  "التاسعة",
  "العاشرة",
];

const num = (n: number) => formatNumber(n, "arabic");

function stageName(chapterNumber: number): string {
  const ordinal = STAGE_ORDINALS[chapterNumber - 1];
  return ordinal ? `المرحلة ${ordinal}` : `المرحلة ${num(chapterNumber)}`;
}

export default function StudentLessonCompletePage() {
  const { lessonId } = useParams();
  const id = Number(lessonId);
  const valid = Number.isFinite(id) && id > 0;

  const path = useLearningPath();
  const failure = queryFailure(path);

  if (path.isPending) {
    return (
      <Frame>
        <div
          className="flex flex-col items-center gap-6 py-16"
          role="status"
          aria-busy="true"
        >
          <span className="sr-only">جارٍ تحديث تقدمك…</span>
          <Skeleton className="size-40 rounded-[10px] md:size-[calc(var(--u)*321)]" />
          <Skeleton className="h-8 w-56" />
        </div>
      </Frame>
    );
  }

  if (failure) {
    return (
      <Frame>
        <ErrorState
          className="se-page"
          message={failure.message}
          onRetry={failure.isTransient ? () => void path.refetch() : undefined}
        />
      </Frame>
    );
  }

  const lesson = valid ? findLesson(path.data, id) : undefined;

  if (!lesson) {
    /* A lesson id this account does not have. Named rather than dressed up as a
       completion for something that was never on the path. */
    return (
      <Frame>
        <EmptyState
          className="se-page"
          message="لم يتم العثور على هذا الدرس ضمن مسارك"
          action={
            <Link
              to="/student/path"
              className="text-sm font-semibold text-[#1684ff] hover:underline"
            >
              العودة لمسار التعلم
            </Link>
          }
        />
      </Frame>
    );
  }

  const stage = chapterProgress(path.data, lesson);
  const next = nextLesson(path.data, id);
  const stageDone = stage.total > 0 && stage.completed === stage.total;

  /* The frame's headline, when the path says it is true. Otherwise the same
     slot reports the thing that actually happened. */
  const title = stageDone
    ? `${stageName(lesson.chapterNumber)} اكتملت!`
    : "أحسنت! أكملت الدرس";

  const subtitle = !next
    ? "أنهيت جميع دروس مسارك التعليمي"
    : next.isLocked
      ? "سيتم فتح الدرس التالي قريبًا"
      : stageDone
        ? "تم فتح المرحلة القادمة بنجاح"
        : `الدرس التالي : ${next.title}`;

  /* Where the action goes, and what it is allowed to promise. The server
     unlocks the following node as part of the completion this screen follows,
     so a node that is still locked is not walked into. */
  const action =
    next && !next.isLocked
      ? { to: `/student/lesson/${next.lessonId}`, label: "انتقل للدرس التالي" }
      : { to: `/student/path/${lesson.subjectId}`, label: "العودة لمسار التعلم" };

  return (
    <Frame
      action={
        /* Pinned to the bottom of the screen, not to the frame's y=854. The
           artboard is a fixed 1024 tall, so that coordinate is only the bottom
           on a window of exactly that height; on anything taller the action
           floated with empty white beneath it. Same treatment as the lesson
           action, so the two screens agree. */
        <div className="sticky bottom-0 z-10 mt-auto w-full bg-white px-4 pb-4 md:px-[calc(var(--u)*158)] md:pb-[calc(var(--u)*40)]">
          <Link
            to={action.to}
            className="focus-visible:ring-ring flex w-full items-center justify-center bg-[#1684ff] px-4 text-center font-bold text-white outline-none focus-visible:ring-2 max-md:min-h-12 max-md:rounded-[14px] max-md:py-3 max-md:text-[15px] md:min-h-[calc(var(--u)*70)] md:rounded-[calc(var(--u)*20)] md:py-[calc(var(--u)*15)] md:text-[length:calc(var(--u)*30)] md:leading-[calc(var(--u)*40)]"
          >
            {action.label}
          </Link>
        </div>
      }
    >
      {/* `-translate-x-1/2` is a `md:` class, not an inline `translate`.
          `translate` is a transform: it applies whether or not the element is
          positioned, so inline it also pulled every one of these 50% to the
          left of the phone column, where nothing is centred by `left`. The
          `left`/`top` below are inline because they simply stop resolving once
          the element is static, which is the split the rest of the portal's
          frames use. */}
      <img
        src={stageCompleteArt}
        alt=""
        className="shrink-0 select-none max-md:size-40 md:absolute md:size-[calc(var(--u)*321)] md:rounded-[calc(var(--u)*10)]"
        style={{ left: u(559), top: u(250) }}
      />

      {/* The frame writes the percent sign ahead of the figure; `ltr` holds that
          order however the surrounding paragraph direction resolves. */}
      <p
        dir="ltr"
        className="font-semibold whitespace-nowrap text-[#1dbf90] max-md:text-[28px] md:absolute md:-translate-x-1/2 md:text-[length:calc(var(--u)*40)] md:leading-[calc(var(--u)*71.718)]"
        style={{ left: "50%", top: u(581) }}
      >
        {`% ${stage.total > 0 ? stage.percent : 0}`}
        <span className="sr-only">
          {` - ${num(stage.completed)} من ${num(stage.total)} دروس في هذه المرحلة`}
        </span>
      </p>

      <h1
        className="text-center font-semibold text-balance text-black max-md:text-[22px] md:absolute md:-translate-x-1/2 md:text-[length:calc(var(--u)*40)] md:leading-[calc(var(--u)*71.718)]"
        style={{ left: "50%", top: u(663) }}
      >
        {title}
      </h1>

      {/* Not `whitespace-nowrap` like the frame: this line can carry a real
          lesson title, and the frame's own string is short enough that the cap
          never applies to it. */}
      <p
        className="text-center font-medium text-balance text-black max-md:text-[14px] md:absolute md:-translate-x-1/2 md:max-w-[calc(var(--u)*1124)] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*71.718)]"
        style={{ left: "50%", top: u(735) }}
      >
        {subtitle}
      </p>

    </Frame>
  );
}

/**
 * The frame itself.
 *
 * At frame size the five elements anchor to their own coordinates on a
 * 1024-tall artboard. Below `md` the artboard would scale 40px type down to
 * about 10px, so the same children reflow into a centred column - the inline
 * `left`/`top` simply stop resolving once nothing is positioned, which is the
 * split the rest of the portal's frames use.
 */
function Frame({
  children,
  action,
}: {
  children: React.ReactNode;
  /** The bottom action, outside the positioned region so it can be pinned. */
  action?: React.ReactNode;
}) {
  return (
    <StudentStage stageClassName="flex min-h-svh flex-col bg-white">
      <div className="relative flex w-full flex-1 flex-col items-center justify-center gap-5 px-4 py-10 md:block md:min-h-[calc(var(--u)*820)] md:px-0 md:py-0">
        {children}
      </div>
      {action}
    </StudentStage>
  );
}
