import { useEffect, useMemo, useState } from "react";
import { StudentStage } from "@/portals/student/components/StudentStage";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import {
  useAvailableQuizzes,
  useQuizDetails,
  useSubmitQuiz,
} from "@/hooks/api/useStudent";
import type { QuizDetails } from "@/api/types/student";

const num = (n: number) => formatNumber(n, "arabic");

/** The frame lists four questions and a "next" control, out of twenty. */
const PER_PAGE = 4;

/**
 * Final exam (frame `2264:989`).
 *
 * The frame lays out four questions with a `التالي` control while its navigator
 * numbers twenty, so the paper is paged four at a time rather than rendered as
 * one twenty-question scroll.
 *
 * It has no tab bar and no student top bar, so it is routed outside
 * `StudentLayout` and carries its own chrome.
 *
 * **Which paper it opens.** `?lessonId=` names a lesson, and
 * `/api/Quizzes/student/available` reports a `lessonId` on every quiz - so that
 * is what ties a lesson to its own paper, and it is how the quiz gate reaches
 * this screen. `?quizId=` names one outright. With neither, the screen keeps
 * its original behaviour and opens the first quiz on the account that has not
 * been submitted.
 *
 * The frame draws Latin numerals here. They are Arabic-Indic instead, because
 * the project already settled numerals per portal and one screen opting out
 * would reintroduce exactly the inconsistency that decision removed.
 */
export default function StudentFinalExamPage() {
  const [params] = useSearchParams();
  const askedLesson = Number(params.get("lessonId"));
  const askedQuiz = Number(params.get("quizId"));

  const available = useAvailableQuizzes();

  const quizzes = available.data?.quizzes ?? [];
  /* The lesson's own quiz, the quiz named outright, or - with neither asked
     for - the first one still outstanding. A lesson whose quiz is already
     submitted still resolves to that quiz, so the screen can say so rather
     than silently opening somebody else's paper. */
  const next =
    (Number.isFinite(askedQuiz) && askedQuiz > 0
      ? quizzes.find((q) => q.quizId === askedQuiz)
      : undefined) ??
    (Number.isFinite(askedLesson) && askedLesson > 0
      ? quizzes.find((q) => q.lessonId === askedLesson)
      : undefined) ??
    (Number.isFinite(askedQuiz) || Number.isFinite(askedLesson)
      ? undefined
      : quizzes.find((q) => !q.isSubmitted));

  const details = useQuizDetails(next?.quizId);

  /* Where handing in leads. A paper opened for a lesson returns to that
     lesson's completion screen; one opened on its own has no lesson to go back
     to and lands on the learn tab, as before. */
  const lessonId = next?.lessonId ?? (askedLesson > 0 ? askedLesson : 0);
  const doneTo =
    Number.isFinite(lessonId) && lessonId > 0
      ? `/student/lesson/${lessonId}/complete`
      : "/student";

  /* `details` is disabled until a quiz is picked, and a disabled query sits at
     `pending` forever - so it only counts as loading once there is one. */
  if (available.isPending || (next && details.isPending)) {
    return (
      <StudentStage stageClassName="bg-muted/40 flex min-h-svh flex-col gap-6 py-4 sm:py-6">
        <div className="se-page flex flex-col gap-4">
          <Skeleton className="h-12 w-72" />
          <Skeleton className="h-96 rounded-md" />
        </div>
      </StudentStage>
    );
  }

  const failure = queryFailure(available) ?? queryFailure(details);
  if (failure) {
    return (
      <StudentStage stageClassName="bg-muted/40 flex min-h-svh flex-col py-6">
        <ErrorState className="se-page" message={failure.message} />
      </StudentStage>
    );
  }

  if (!next || !details.data) {
    return (
      <StudentStage stageClassName="bg-muted/40 flex min-h-svh flex-col py-6">
        <EmptyState
          className="se-page"
          message={
            askedLesson > 0
              ? "لا يوجد اختبار متاح لهذا الدرس"
              : "لا يوجد امتحان متاح حاليًا"
          }
          action={
            <Link
              to={doneTo}
              className="text-primary text-sm font-semibold hover:underline"
            >
              متابعة
            </Link>
          }
        />
      </StudentStage>
    );
  }

  /* `alreadySubmitted` is the API's own record that this paper is done. Handed
     back rather than reopened: submitting a second time would post a duplicate
     attempt for a quiz the account has already answered. */
  if (details.data.quiz.alreadySubmitted) {
    return (
      <StudentStage stageClassName="bg-muted/40 flex min-h-svh flex-col py-6">
        <EmptyState
          className="se-page"
          message={`تم تسليم ${details.data.quiz.quizTitle} بالفعل`}
          action={
            <Link
              to={doneTo}
              className="text-primary text-sm font-semibold hover:underline"
            >
              متابعة
            </Link>
          }
        />
      </StudentStage>
    );
  }

  return <ExamPaper quiz={details.data} doneTo={doneTo} />;
}

function ExamPaper({ quiz, doneTo }: { quiz: QuizDetails; doneTo: string }) {
  const navigate = useNavigate();
  const submit = useSubmitQuiz();

  const [page, setPage] = useState(0);
  /** questionId -> answerId. */
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const totalSeconds = quiz.quiz.timeLimitMinutes * 60;
  const remaining = useCountdown(totalSeconds);

  const pageCount = Math.max(1, Math.ceil(quiz.questions.length / PER_PAGE));
  const questions = useMemo(
    () => quiz.questions.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE),
    [quiz.questions, page],
  );

  const answeredCount = Object.keys(answers).length;

  const handIn = () =>
    submit
      .mutateAsync({
        quizId: quiz.quiz.quizId,
        // The clock counts down, so what is spent is the difference.
        timeTakenMinutes: Math.round((totalSeconds - remaining) / 60),
        answers: quiz.questions.map((q) => ({
          questionId: q.questionId,
          selectedAnswerId: answers[q.questionId] ?? null,
        })),
      })
      .then(() => navigate(doneTo, { replace: true }))
      .catch(() => {
        // Surfaced through `submit.error` below.
      });

  return (
    <StudentStage stageClassName="bg-muted/40 flex min-h-svh flex-col gap-6 py-4 sm:py-6">
      <header className="se-page flex items-start justify-between gap-4 !pb-0">
        <Logo className="size-12 shrink-0" />
        <div className="text-start">
          <h1 className="text-lg font-bold">{quiz.quiz.quizTitle}</h1>
          <p className="text-primary font-semibold">{quiz.quiz.subjectName}</p>
        </div>
      </header>

      <div className="se-page grid items-start gap-4 !pt-0 md:grid-cols-[minmax(0,16rem)_1fr]">
        {/* Navigator leads at the inline-start edge, matching the frame. */}
        <aside className="border-border bg-card flex flex-col gap-4 rounded-md border p-4">
          <p
            className="border-border bg-card w-fit rounded-sm border px-4 py-2 font-semibold tabular-nums"
            role="timer"
            aria-live="off"
          >
            {formatClock(remaining)}
          </p>

          <h2 className="text-center text-base font-semibold">أسئلة الامتحان</h2>

          <ol className="grid grid-cols-4 gap-2">
            {quiz.questions.map((question, i) => {
              const answered = answers[question.questionId] !== undefined;
              const onPage = Math.floor(i / PER_PAGE) === page;
              return (
                <li key={question.questionId}>
                  <button
                    type="button"
                    onClick={() => setPage(Math.floor(i / PER_PAGE))}
                    aria-current={onPage ? "true" : undefined}
                    className={cn(
                      "flex w-full flex-col items-center gap-1 rounded-xs border py-1.5 text-sm font-semibold tabular-nums transition-colors",
                      "focus-visible:ring-ring outline-none focus-visible:ring-2",
                      onPage
                        ? "border-primary bg-accent"
                        : "border-border bg-card hover:bg-muted",
                    )}
                  >
                    {num(question.questionNumber)}
                    {/* State is carried by the label too - a 5px dot is not a
                        readable signal on its own. */}
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        answered ? "bg-success" : "bg-destructive",
                      )}
                      role="img"
                      aria-label={
                        answered
                          ? `السؤال ${num(question.questionNumber)} تمت الإجابة عليه`
                          : `السؤال ${num(question.questionNumber)} بدون إجابة`
                      }
                    />
                  </button>
                </li>
              );
            })}
          </ol>

          <p className="text-muted-foreground text-center text-sm" role="status">
            {`أجبت عن ${num(answeredCount)} من ${num(quiz.questions.length)}`}
          </p>
        </aside>

        <section className="border-border bg-card flex flex-col gap-6 rounded-md border p-4 sm:p-6">
          {questions.map((question) => (
            <fieldset key={question.questionId} className="flex flex-col gap-3">
              <legend className="sr-only">
                {`السؤال ${num(question.questionNumber)}: ${question.questionText}`}
              </legend>

              <div className="bg-accent flex items-center gap-3 rounded-sm p-3">
                <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums">
                  {num(question.questionNumber)}
                </span>
                <p className="min-w-0 flex-1 text-start font-semibold">
                  {question.questionText}
                </p>
                <span className="text-primary shrink-0 text-sm">
                  {`${num(question.marks)} علامة`}
                </span>
              </div>

              <div className="flex flex-col gap-2 px-2 sm:px-6">
                {question.answers.map((option, i) => {
                  const checked =
                    answers[question.questionId] === option.answerId;
                  return (
                    <label
                      key={option.answerId}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-sm border px-4 py-3 transition-colors",
                        "has-focus-visible:ring-ring has-focus-visible:ring-2",
                        checked
                          ? "border-primary bg-accent"
                          : "border-border hover:bg-muted",
                      )}
                    >
                      <input
                        type="radio"
                        name={`question-${question.questionId}`}
                        checked={checked}
                        onChange={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [question.questionId]: option.answerId,
                          }))
                        }
                        className="accent-primary size-5 shrink-0"
                      />
                      <span className="min-w-0 flex-1 text-start text-sm">
                        {num(i + 1)}. {option.answerText}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {submit.isError ? (
            <ErrorState message={submit.error.message} className="py-2" />
          ) : null}

          <div className="border-border flex items-center justify-between gap-3 border-t pt-4">
            <Button onClick={handIn} disabled={submit.isPending}>
              {submit.isPending ? "جارٍ التسليم…" : "تسليم الامتحان"}
            </Button>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                السابق
              </Button>
              <Button
                variant="outline"
                disabled={page >= pageCount - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                التالي
              </Button>
            </div>
          </div>
        </section>
      </div>
    </StudentStage>
  );
}

/**
 * The exam clock.
 *
 * It genuinely runs: a timer frozen at its starting value is a dead control
 * dressed as a live one. It stops at zero rather than going negative.
 */
function useCountdown(seconds: number) {
  const [remaining, setRemaining] = useState(seconds);
  const expired = remaining <= 0;

  // Keyed on `expired`, not on `remaining`: depending on the value would tear
  // the interval down and rebuild it on every tick, which drifts.
  useEffect(() => {
    if (expired) return;
    const id = window.setInterval(
      () => setRemaining((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => window.clearInterval(id);
  }, [expired]);

  return remaining;
}

function formatClock(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((part) => num(part).padStart(2, num(0)))
    .join(":");
}
