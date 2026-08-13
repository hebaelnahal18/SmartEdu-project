import { StudentStage } from "@/portals/student/components/StudentStage";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { Skeleton } from "@/components/ui/skeleton";
import {
  GateScreen,
  type GateConfig,
} from "@/portals/student/components/GateScreen";
import { useParams } from "react-router-dom";
import { useLearningPath } from "@/hooks/api/useStudent";
import { findLesson } from "@/portals/student/courses";
import type { LearningPathNode } from "@/api/types/student";
import { formatNumber } from "@/lib/format";

/**
 * The three gate frames.
 *
 * `1913:1276` ابدأ المشاهدة · `2054:870` ابدأ الاختبار · `2054:743` انتقل للمراجعة
 *
 * All three are the same screen with different copy and a different
 * destination, and all three are about **one lesson**: the one named by
 * `:lessonId` on the route. The lesson's title, chapter and subject come from
 * that node on `/api/StudentDashboard/learning-path`, and so do the three
 * destinations - the quiz is that lesson's quiz and the deck is that lesson's
 * subject, rather than whatever the account happened to have first.
 *
 * Visited without an id - a cold hit on `/student/gate/watch` - there is
 * nothing in the API that says which lesson was meant, so `currentLesson`
 * stands in, which is the lesson the student is actually on.
 */
export type GateKind = "watch" | "quiz" | "review";

const num = (n: number) => formatNumber(n, "arabic");

/** Per-gate copy and destination, filled in from the current lesson. */
const SHAPE: Record<
  GateKind,
  {
    title: (lesson: LearningPathNode) => string;
    tail: string;
    note?: string;
    ctaLabel: string;
    ctaTo: (lesson: LearningPathNode) => string;
  }
> = {
  watch: {
    title: (lesson) => lesson.title,
    /* Not "شاهد الدرس": there is nothing to watch. A lesson is read and worked
       through - teaching steps, then exercises - and the note below is now
       simply true, because finishing those exercises is what records the
       completion that unlocks the next lesson. */
    tail: "اقرأ الدرس وأجب عن تمارينه قبل الانتقال",
    note: "تذكر : عليك إنهاء تمارين الدرس لفتح الدرس التالي",
    ctaLabel: "ابدأ",
    ctaTo: (lesson) => `/student/lesson/${lesson.lessonId}`,
  },
  quiz: {
    title: (lesson) => `اختبار ${lesson.title}`,
    tail: "أجب عن الأسئلة القصيرة لفتح الدرس التالي",
    /* The frame's "لديك ثلاث محاولات فقط" is not carried: nothing in the API
       counts attempts or limits them, so the line would be a rule the backend
       does not enforce. `alreadySubmitted` on the quiz is the only attempt
       state there is. */
    ctaLabel: "ابدأ الاختبار",
    /* `/student/final` is the screen wired to `/api/Quizzes/student/*`. The
       lesson travels with it: `/api/Quizzes/student/available` reports a
       `lessonId` per quiz, which is what lets that screen open *this* lesson's
       paper rather than the first unsubmitted one on the account. */
    ctaTo: (lesson) => `/student/final?lessonId=${lesson.lessonId}`,
  },
  review: {
    title: (lesson) => `مراجعة ${lesson.title}`,
    tail: "راجع الكلمات التي حفظتها قبل الانتقال",
    ctaLabel: "انتقل للمراجعة",
    /* The deck endpoint filters by subject, so the gate opens the cards for the
       subject this lesson belongs to. */
    ctaTo: (lesson) => `/student/review/cards?subjectId=${lesson.subjectId}`,
  },
};

export default function StudentGatePage({ kind }: { kind: GateKind }) {
  const { lessonId } = useParams();
  const path = useLearningPath();

  if (path.isPending) {
    return (
      <StudentStage stageClassName="bg-player flex min-h-svh flex-col justify-center p-5">
        <Skeleton className="h-8 w-2/3 self-center" />
      </StudentStage>
    );
  }

  const failure = queryFailure(path);
  if (failure) {
    return (
      <StudentStage stageClassName="bg-player flex min-h-svh flex-col justify-center p-5">
        <ErrorState message={failure.message} />
      </StudentStage>
    );
  }

  /* The lesson the route names, first. Failing that - a bare gate, or an id
     this account does not have - `currentLesson`, which is null once every
     lesson is done and on a fresh account before the path is generated, so the
     first unlocked node stands in behind it. The gate always names something
     real or says it has nothing. */
  const wanted = Number(lessonId);
  const lesson =
    (Number.isFinite(wanted) ? findLesson(path.data, wanted) : undefined) ??
    path.data?.currentLesson ??
    (path.data?.learningPath ?? []).find((node) => !node.isLocked) ??
    null;

  if (!lesson) {
    return (
      <StudentStage stageClassName="bg-player flex min-h-svh flex-col justify-center p-5">
        <EmptyState message="لا يوجد درس متاح حاليًا" />
      </StudentStage>
    );
  }

  const shape = SHAPE[kind];
  const config: GateConfig = {
    title: shape.title(lesson),
    subtitle: `القسم ${num(lesson.chapterNumber)} · ${lesson.subjectName} : ${shape.tail}`,
    note: shape.note ? shape.note : undefined,
    ctaLabel: shape.ctaLabel,
    ctaTo: shape.ctaTo(lesson),
    /* Back to the path this lesson is on, not the unscoped one - closing a gate
       has to land where it was opened from. */
    closeTo: `/student/path/${lesson.subjectId}`,
  };

  return <GateScreen config={config} />;
}
