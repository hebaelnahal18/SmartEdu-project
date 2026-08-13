import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ActivityShell,
  AnswerPanel,
  BODY_BOTTOM,
  Tile,
  type ActivityFeedback,
} from "@/portals/student/components/ActivityShell";
import { StudentStage } from "@/portals/student/components/StudentStage";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { Skeleton } from "@/components/ui/skeleton";
import { Icon } from "@/components/icons";
import {
  useCompleteLesson,
  useLearningLesson,
  useLearningPath,
} from "@/hooks/api/useStudent";
import { findLesson } from "@/portals/student/courses";
import { isExercise } from "@/portals/student/learning/types";
import {
  correctionOf,
  isCorrect,
  isReady,
  type Draft,
} from "@/portals/student/learning/grading";
import type {
  BlanksStep,
  ChoiceStep,
  LessonStep,
  MatchStep,
  OrderStep,
  TrueFalseStep,
} from "@/portals/student/learning/types";
import { formatNumber } from "@/lib/format";
import { u } from "@/portals/student/unit";
import { cn } from "@/lib/utils";

/**
 * A lesson, worked through.
 *
 * The lesson is a run of steps - teaching, then practice - and it is finished by
 * reaching the end of them, not by opening the screen. Only then is the
 * completion recorded, which is what unlocks the next lesson.
 *
 * The chrome is the activity frames' (`2070:1468`, `2082:744`, `1913:1271`);
 * each step draws its own body inside it. Nothing here plays media.
 */

const num = (n: number) => formatNumber(n, "arabic");
const TOTAL_HEARTS = 3;

export default function StudentLessonPage() {
  const { lessonId } = useParams();
  const id = Number(lessonId);
  const valid = Number.isFinite(id) && id > 0;

  const lesson = useLearningLesson(valid ? id : undefined);
  const path = useLearningPath();
  const complete = useCompleteLesson();
  const navigate = useNavigate();

  const node = findLesson(path.data, id);
  const backTo = node ? `/student/path/${node.subjectId}` : "/student/path";

  const [index, setIndex] = useState(0);
  const [hearts, setHearts] = useState(TOTAL_HEARTS);
  const [score, setScore] = useState(0);
  const [draft, setDraft] = useState<Draft>(null);
  /** `null` until the step is checked; then whether it was right. */
  const [judged, setJudged] = useState<boolean | null>(null);

  const steps = useMemo(() => lesson.data?.steps ?? [], [lesson.data]);
  const exerciseCount = useMemo(
    () => steps.filter(isExercise).length,
    [steps],
  );

  if (lesson.isPending) {
    return (
      <StudentStage stageClassName="flex min-h-svh flex-col gap-4 p-5">
        <Skeleton className="h-24 rounded-md" />
        <Skeleton className="h-40 rounded-md" />
      </StudentStage>
    );
  }

  const failure = queryFailure(lesson);
  if (!valid || failure || !lesson.data) {
    return (
      <StudentStage stageClassName="flex min-h-svh flex-col justify-center gap-4 p-5">
        {failure ? (
          <ErrorState message={failure.message} />
        ) : (
          <EmptyState message="لم يتم العثور على هذا الدرس" />
        )}
        <Link
          to={backTo}
          className="text-primary text-center text-base font-semibold hover:underline"
        >
          العودة لمسار التعلم
        </Link>
      </StudentStage>
    );
  }

  /* A locked lesson, reached by typing its URL.
     The path refuses to open one and the course list draws it without a link,
     but neither of those guards the route itself - so this lesson could be
     worked through and completed out of order, unlocking the rest of its
     subject behind it. Checked only once the path has actually loaded, so a
     slow first paint does not lock a lesson that is in fact open. */
  if (path.data && node?.isLocked) {
    return (
      <StudentStage stageClassName="flex min-h-svh flex-col justify-center gap-4 p-5">
        <EmptyState message="أكمل الدرس السابق أولاً لفتح هذا الدرس" />
        <Link
          to={backTo}
          className="text-primary text-center text-base font-semibold hover:underline"
        >
          العودة لمسار التعلم
        </Link>
      </StudentStage>
    );
  }

  /* A lesson with no steps has nothing to work through, so there is nothing to
     finish either. Only reachable with the repository switched to the API,
     which has no interactive content to serve. */
  if (steps.length === 0) {
    return (
      <StudentStage stageClassName="flex min-h-svh flex-col justify-center gap-4 p-5">
        <EmptyState message="لا يوجد محتوى تفاعلي لهذا الدرس بعد" />
        <Link
          to={backTo}
          className="text-primary text-center text-base font-semibold hover:underline"
        >
          العودة لمسار التعلم
        </Link>
      </StudentStage>
    );
  }

  const finished = index >= steps.length;
  const failed = hearts <= 0;

  /* --- The result, once the run is over ---------------------------------- */
  if (finished || failed) {
    const passed = !failed;
    return (
      <ResultScreen
        title={lesson.data.title}
        score={score}
        total={exerciseCount}
        passed={passed}
        pending={complete.isPending}
        error={complete.error?.message}
        backTo={backTo}
        onRetry={() => {
          setIndex(0);
          setHearts(TOTAL_HEARTS);
          setScore(0);
          setDraft(null);
          setJudged(null);
        }}
        onFinish={() =>
          complete.mutate(id, {
            onSuccess: () =>
              navigate(`/student/lesson/${id}/complete`, { replace: true }),
          })
        }
      />
    );
  }

  const step = steps[index];
  const teaching = !isExercise(step);

  const advance = () => {
    setIndex((i) => i + 1);
    setDraft(null);
    setJudged(null);
  };

  const check = () => {
    const correct = isCorrect(step, draft);
    setJudged(correct);
    if (correct) setScore((s) => s + 1);
    else setHearts((h) => h - 1);
  };

  const feedback: ActivityFeedback | null =
    judged === null
      ? null
      : {
          correct: judged,
          title: judged ? "أحسنت صنعا !" : "إجابة غير صحيحة",
          detail: judged ? explanationOf(step) : correctionOf(step),
        };

  return (
    <ActivityShell
      prompt={teaching ? undefined : promptOf(step)}
      hearts={hearts}
      totalHearts={TOTAL_HEARTS}
      step={index + 1}
      stepCount={steps.length}
      closeTo={backTo}
      feedback={feedback}
      actionLabel={teaching || judged !== null ? "التالي" : "تحقق"}
      actionDisabled={!teaching && judged === null && !isReady(step, draft)}
      onAction={teaching || judged !== null ? advance : check}
    >
      {/* Keyed by position, so a step's own internal state cannot survive into
          the next one. Two matching exercises in a row otherwise reused the
          same component instance and carried the half-made pairing over. */}
      <StepBody
        key={index}
        step={step}
        draft={draft}
        onDraft={setDraft}
        locked={judged !== null}
      />
    </ActivityShell>
  );
}

/* -------------------------------------------------------------------------
   Step bodies
   ------------------------------------------------------------------------- */

function StepBody({
  step,
  draft,
  onDraft,
  locked,
}: {
  step: LessonStep;
  draft: Draft;
  onDraft: (next: Draft) => void;
  locked: boolean;
}) {
  switch (step.kind) {
    case "reading":
      return <ReadingBody step={step} />;
    case "card":
      return <CardBody step={step} />;
    case "choice":
      return (
        <ChoiceBody
          step={step}
          value={draft as number | null}
          onChange={onDraft}
          locked={locked}
        />
      );
    case "trueFalse":
      return (
        <TrueFalseBody
          step={step}
          value={draft as boolean | null}
          onChange={onDraft}
          locked={locked}
        />
      );
    case "order":
      return (
        <OrderBody
          step={step}
          value={(draft as string[]) ?? []}
          onChange={onDraft}
          locked={locked}
        />
      );
    case "blanks":
      return (
        <BlanksBody
          step={step}
          value={(draft as (string | null)[]) ?? []}
          onChange={onDraft}
          locked={locked}
        />
      );
    case "match":
      return (
        <MatchBody
          step={step}
          value={(draft as Record<number, number>) ?? {}}
          onChange={onDraft}
          locked={locked}
        />
      );
  }
}

/** Teaching prose: a heading, paragraphs, an example block and a note. */
function ReadingBody({ step }: { step: Extract<LessonStep, { kind: "reading" }> }) {
  return (
    /* Capped and scrollable at frame size only. The artboard gives this slot
       166 to 860 before the action, and a long explanation would otherwise run
       straight through the button. Below `md` it is in normal flow and the page
       simply gets longer, which is the right behaviour on a phone. */
    <article
      className="mx-4 mt-4 flex flex-col gap-3 rounded-[16px] bg-[#c5daff]/40 p-4 text-start md:absolute md:mx-0 md:mt-0 md:max-h-[calc(var(--u)*674)] md:w-[calc(var(--u)*1124)] md:gap-[calc(var(--u)*20)] md:overflow-y-auto md:rounded-[calc(var(--u)*20)] md:p-[calc(var(--u)*40)]"
      style={{ left: u(158), top: u(166) }}
    >
      <h1 className="font-bold text-black max-md:text-[17px] md:text-[length:calc(var(--u)*32)] md:leading-[calc(var(--u)*50)]">
        {step.title}
      </h1>

      {step.paragraphs.map((paragraph, i) => (
        <p
          key={i}
          className="text-black/80 max-md:text-[14px] md:text-[length:calc(var(--u)*22)] md:leading-[calc(var(--u)*40)]"
        >
          {paragraph}
        </p>
      ))}

      {step.example ? (
        <p
          className="rounded-[12px] bg-white px-4 py-3 font-semibold text-[#1684ff] max-md:text-[14px] md:rounded-[calc(var(--u)*16)] md:px-[calc(var(--u)*24)] md:py-[calc(var(--u)*18)] md:text-[length:calc(var(--u)*22)] md:leading-[calc(var(--u)*36)]"
          dir="auto"
        >
          {step.example}
        </p>
      ) : null}

      {step.note ? (
        <p className="font-medium text-[#1dbf90] max-md:text-[13px] md:text-[length:calc(var(--u)*20)] md:leading-[calc(var(--u)*34)]">
          {`تذكر : ${step.note}`}
        </p>
      ) : null}
    </article>
  );
}

/** A concept card - term, meaning, example. */
function CardBody({ step }: { step: Extract<LessonStep, { kind: "card" }> }) {
  return (
    <div
      className="mx-4 mt-4 flex flex-col items-center gap-3 rounded-[16px] border-2 border-[#1684ff] bg-white p-5 text-center md:absolute md:mx-0 md:mt-0 md:w-[calc(var(--u)*1124)] md:gap-[calc(var(--u)*24)] md:rounded-[calc(var(--u)*20)] md:border-[length:calc(var(--u)*3)] md:p-[calc(var(--u)*48)]"
      style={{ left: u(158), top: u(220) }}
    >
      <p className="font-bold text-black max-md:text-[20px] md:text-[length:calc(var(--u)*40)] md:leading-[calc(var(--u)*60)]">
        {step.term}
      </p>
      <span
        aria-hidden
        className="h-px w-2/3 bg-[#555353]"
      />
      <p className="font-semibold text-[#555353] max-md:text-[14px] md:text-[length:calc(var(--u)*24)] md:leading-[calc(var(--u)*40)]">
        {step.meaning}
      </p>
      {step.example ? (
        <p className="text-[#1684ff] max-md:text-[13px] md:text-[length:calc(var(--u)*22)] md:leading-[calc(var(--u)*36)]">
          {step.example}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Pick one (`2082:744`).
 *
 * The frame stacks two rows at 757 and 863, 1124 x 81. Those are the unanswered
 * state - the answer panel replaces them once the step is answered - but the
 * second of them already runs to 944, under the action at 904, and a third
 * would run to 1050, past the bottom of the artboard.
 *
 * So the stack is anchored to its **last** row instead: rows keep the frame's
 * 1124 x 81 and its 25 gap, and the block grows upward from `BODY_BOTTOM`. Two
 * options land within a few pixels of the frame's own pair; three and four fit
 * without touching the action.
 */
const OPTION_HEIGHT = 81;
const OPTION_GAP = 25;

function optionTop(index: number, count: number): number {
  const stack = count * OPTION_HEIGHT + (count - 1) * OPTION_GAP;
  return BODY_BOTTOM - stack + index * (OPTION_HEIGHT + OPTION_GAP);
}

function ChoiceBody({
  step,
  value,
  onChange,
  locked,
}: {
  step: ChoiceStep;
  value: number | null;
  onChange: (next: number) => void;
  locked: boolean;
}) {
  return (
    <div
      /* Static and zero-height at frame size rather than `display: contents`.
         The rows position against the artboard either way - a static box is not
         a containing block - but `contents` drops the element from the
         accessibility tree in several browsers, taking the radio group with
         it. */
      className="mx-4 mt-3 flex flex-col gap-2 md:mx-0 md:mt-0 md:block md:h-0"
      role="radiogroup"
      aria-label={step.prompt}
    >
      {step.options.map((option, i) => (
        <OptionRow
          key={i}
          top={optionTop(i, step.options.length)}
          label={option}
          selected={value === i}
          state={
            !locked
              ? value === i
                ? "chosen"
                : "idle"
              : i === step.answer
                ? "correct"
                : value === i
                  ? "wrong"
                  : "idle"
          }
          disabled={locked}
          onClick={() => onChange(i)}
        />
      ))}
    </div>
  );
}

function TrueFalseBody({
  step,
  value,
  onChange,
  locked,
}: {
  step: TrueFalseStep;
  value: boolean | null;
  onChange: (next: boolean) => void;
  locked: boolean;
}) {
  return (
    <>
      <AnswerPanel>
        <p
          className="text-center font-semibold text-black max-md:text-[15px] md:text-[length:calc(var(--u)*28)] md:leading-[calc(var(--u)*45)]"
          dir="auto"
        >
          {step.statement}
        </p>
      </AnswerPanel>

      <div
        className="mx-4 mt-3 flex flex-col gap-2 md:mx-0 md:mt-0 md:block md:h-0"
        role="radiogroup"
        aria-label={step.prompt}
      >
        {[true, false].map((option, i) => (
          <OptionRow
            key={String(option)}
            top={optionTop(i, 2)}
            label={option ? "صحيح" : "خطأ"}
            selected={value === option}
            state={
              !locked
                ? value === option
                  ? "chosen"
                  : "idle"
                : option === step.answer
                  ? "correct"
                  : value === option
                    ? "wrong"
                    : "idle"
            }
            disabled={locked}
            onClick={() => onChange(option)}
          />
        ))}
      </div>
    </>
  );
}

/** One 1124 x 81 answer row at the frame's own x. */
function OptionRow({
  top,
  label,
  selected,
  state,
  disabled,
  onClick,
}: {
  top: number;
  label: string;
  selected: boolean;
  state: "idle" | "chosen" | "correct" | "wrong";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={onClick}
      /* `min-h`, not `h`: an answer can be a full sentence, and at 1124 wide a
         long one wraps to a second line. A fixed 81 would cut it. Padding and
         a centred, balanced wrap keep short answers looking exactly like the
         frame's single-line rows. */
      className={cn(
        "focus-visible:ring-ring flex w-full items-center justify-center rounded-[12px] border-2 bg-white text-center text-balance text-black transition-colors outline-none focus-visible:ring-2 max-md:px-3 max-md:py-3 max-md:text-[14px] md:absolute md:min-h-[calc(var(--u)*81)] md:w-[calc(var(--u)*1124)] md:rounded-[calc(var(--u)*20)] md:px-[calc(var(--u)*32)] md:py-[calc(var(--u)*16)] md:text-[length:calc(var(--u)*28)] md:leading-[calc(var(--u)*44)]",
        state === "idle" && "border-[#1684ff]/40 hover:border-[#1684ff]",
        state === "chosen" && "border-[#1684ff] bg-[#1684ff]/10",
        state === "correct" && "border-[#1dbf90] bg-[#1dbf90]/10",
        state === "wrong" && "border-destructive bg-destructive/10",
      )}
      style={{ left: u(158), top: u(top) }}
    >
      {label}
    </button>
  );
}

/**
 * Order the words (`2070:1468`).
 *
 * The answer is built in the light panel over the frame's dashed rule; the
 * tiles are offered below it in the frame's own shuffled order. Tapping a tile
 * moves it up, tapping a placed word sends it back.
 */
function OrderBody({
  step,
  value,
  onChange,
  locked,
}: {
  step: OrderStep;
  value: string[];
  onChange: (next: string[]) => void;
  locked: boolean;
}) {
  const remaining = useMemo(() => {
    const taken = [...value];
    return step.shuffled.filter((word) => {
      const at = taken.indexOf(word);
      if (at === -1) return true;
      taken.splice(at, 1);
      return false;
    });
  }, [step.shuffled, value]);

  return (
    <>
      <AnswerPanel className="max-md:flex-wrap">
        <div className="flex w-full flex-wrap items-center justify-center gap-2 md:gap-[calc(var(--u)*16)]">
          {value.length === 0 ? (
            <span
              aria-hidden
              className="w-full border-b-2 border-dashed border-black/40 max-md:h-6 md:h-[calc(var(--u)*40)]"
            />
          ) : (
            value.map((word, i) => (
              <Tile
                key={`${word}-${i}`}
                state={locked ? "idle" : "chosen"}
                disabled={locked}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                {word}
              </Tile>
            ))
          )}
        </div>
      </AnswerPanel>

      <div
        className="mx-4 mt-3 flex flex-wrap items-center justify-center gap-2 md:absolute md:mx-0 md:mt-0 md:w-[calc(var(--u)*1124)] md:gap-[calc(var(--u)*16)]"
        style={{ left: u(158), top: u(680) }}
      >
        {remaining.map((word, i) => (
          <Tile
            key={`${word}-${i}`}
            disabled={locked}
            onClick={() => onChange([...value, word])}
          >
            {word}
          </Tile>
        ))}
      </div>
    </>
  );
}

/**
 * Fill the gaps (`1913:1271`).
 *
 * The sentence sits in the light panel with a white box at each gap; the
 * letter bank is the frame's own two rows below it. Tapping a letter fills the
 * first empty gap, tapping a filled gap clears it.
 */
function BlanksBody({
  step,
  value,
  onChange,
  locked,
}: {
  step: BlanksStep;
  value: (string | null)[];
  onChange: (next: (string | null)[]) => void;
  locked: boolean;
}) {
  const filled =
    value.length === step.answers.length
      ? value
      : Array.from({ length: step.answers.length }, () => null);

  /* `ذهبت ... خضر{0}وات ...` - split on the placeholders so the gaps can be
     rendered as boxes inline with the words. */
  const parts = step.template.split(/(\{\d+\})/);

  return (
    <>
      <AnswerPanel>
        <p
          className="flex flex-wrap items-center justify-center gap-x-1 gap-y-2 text-center font-semibold text-black max-md:text-[15px] md:gap-x-[calc(var(--u)*4)] md:text-[length:calc(var(--u)*28)] md:leading-[calc(var(--u)*45)]"
          dir="rtl"
        >
          {parts.map((part, i) => {
            const gap = /^\{(\d+)\}$/.exec(part);
            if (!gap) return <span key={i}>{part}</span>;

            const slot = Number(gap[1]);
            const letter = filled[slot];
            return (
              <button
                key={i}
                type="button"
                disabled={locked || letter === null}
                onClick={() =>
                  onChange(filled.map((v, j) => (j === slot ? null : v)))
                }
                aria-label={
                  letter ? `الفراغ ${num(slot + 1)}: ${letter}` : `فراغ ${num(slot + 1)}`
                }
                className={cn(
                  "focus-visible:ring-ring inline-grid place-items-center rounded-[6px] border-2 bg-white align-middle outline-none focus-visible:ring-2 max-md:size-8 md:size-[calc(var(--u)*48)] md:rounded-[calc(var(--u)*8)]",
                  locked
                    ? letter === step.answers[slot]
                      ? "border-[#1dbf90]"
                      : "border-destructive"
                    : "border-[#1684ff]",
                )}
              >
                {letter}
              </button>
            );
          })}
        </p>
      </AnswerPanel>

      {/* Five across on a phone, the frame's seven at frame size. Seven columns
          inside a 320 viewport gave each letter a 36px box - under the 44px
          touch target, and the narrowest thing in the build. Five gets it to
          about 53px, and there is vertical room for the extra row. */}
      <div
        className="mx-4 mt-3 grid grid-cols-5 gap-1.5 md:absolute md:mx-0 md:mt-0 md:w-[calc(var(--u)*1124)] md:grid-cols-7 md:gap-[calc(var(--u)*12)]"
        style={{ left: u(158), top: u(660) }}
      >
        {step.tiles.map((letter, i) => (
          <Tile
            key={`${letter}-${i}`}
            disabled={locked || filled.every((v) => v !== null)}
            className="!px-0 text-center"
            onClick={() => {
              const next = [...filled];
              const slot = next.findIndex((v) => v === null);
              if (slot === -1) return;
              next[slot] = letter;
              onChange(next);
            }}
          >
            {letter}
          </Tile>
        ))}
      </div>
    </>
  );
}

/**
 * Pair the two columns (`1913:1250`).
 *
 * Tap on the right, then on the left, and the pair locks in. The frame pairs
 * words with photographs; the photographs are not exported assets, so the
 * second column carries each word's meaning as text - the interaction is the
 * frame's.
 */
function MatchBody({
  step,
  value,
  onChange,
  locked,
}: {
  step: MatchStep;
  value: Record<number, number>;
  onChange: (next: Record<number, number>) => void;
  locked: boolean;
}) {
  const [picked, setPicked] = useState<number | null>(null);

  /* The right column is offered in a fixed rotation rather than in the order
     the pairs are written, so the answer is not simply "row against row". */
  const rights = useMemo(
    () => step.pairs.map((_, i) => (i + 1) % step.pairs.length),
    [step.pairs],
  );

  return (
    <div
      className="mx-4 mt-3 grid grid-cols-2 gap-3 md:absolute md:mx-0 md:mt-0 md:w-[calc(var(--u)*1124)] md:gap-[calc(var(--u)*24)]"
      style={{ left: u(158), top: u(380) }}
    >
      <div className="flex flex-col gap-2 md:gap-[calc(var(--u)*16)]">
        {step.pairs.map((pair, i) => {
          const pairedWith = value[i];
          return (
            <Tile
              key={pair.left}
              className="w-full"
              disabled={locked}
              state={
                locked
                  ? value[i] === i
                    ? "correct"
                    : "wrong"
                  : picked === i
                    ? "chosen"
                    : pairedWith !== undefined
                      ? "correct"
                      : "idle"
              }
              onClick={() => setPicked(picked === i ? null : i)}
            >
              {pair.left}
              {pairedWith !== undefined ? (
                <span className="block text-[0.7em] opacity-70">
                  {step.pairs[pairedWith].right}
                </span>
              ) : null}
            </Tile>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 md:gap-[calc(var(--u)*16)]">
        {rights.map((rightIndex) => {
          const used = Object.values(value).includes(rightIndex);
          return (
            <Tile
              key={step.pairs[rightIndex].right}
              className="w-full"
              disabled={locked || picked === null || used}
              state={used ? "chosen" : "idle"}
              onClick={() => {
                if (picked === null) return;
                onChange({ ...value, [picked]: rightIndex });
                setPicked(null);
              }}
            >
              {step.pairs[rightIndex].right}
            </Tile>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------
   Judging
   ------------------------------------------------------------------------- */

function promptOf(step: LessonStep): string | undefined {
  return "prompt" in step ? step.prompt : undefined;
}

function explanationOf(step: LessonStep): string | undefined {
  return "explanation" in step ? step.explanation : undefined;
}

/* -------------------------------------------------------------------------
   Result
   ------------------------------------------------------------------------- */

/**
 * The score, and the only place a lesson can be completed from.
 *
 * Running out of hearts ends the run without recording anything - the lesson
 * stays unfinished and the next one stays locked, which is what makes the
 * exercises worth answering.
 */
function ResultScreen({
  title,
  score,
  total,
  passed,
  pending,
  error,
  backTo,
  onRetry,
  onFinish,
}: {
  title: string;
  score: number;
  total: number;
  passed: boolean;
  pending: boolean;
  error?: string;
  backTo: string;
  onRetry: () => void;
  onFinish: () => void;
}) {
  return (
    <StudentStage stageClassName="flex min-h-svh flex-col bg-white">
      {/* Content centred in the space above the actions; the actions themselves
          sit at the bottom of the screen, the same as every other action in the
          lesson flow. */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
        {/* The project's own icons rather than a typed glyph - a literal ✓ is
            the one mark on these screens whose weight and metrics come from
            whatever font happens to resolve it. */}
        <span
          className={cn(
            "grid size-20 place-items-center rounded-full text-white",
            passed ? "bg-[#1dbf90]" : "bg-destructive",
          )}
          aria-hidden
        >
          <Icon name={passed ? "success" : "danger"} size={40} />
        </span>

        <h1 className="text-xl font-bold text-black">
          {passed ? "أنهيت التمارين !" : "نفدت المحاولات"}
        </h1>

        <p className="text-base font-semibold text-[#1684ff]">
          {`${num(score)} من ${num(total)} إجابات صحيحة`}
        </p>

        <p className="text-sm text-black/60">
          {passed
            ? `أنهِ الدرس لتسجيل تقدمك في ${title}`
            : "أعد المحاولة لإنهاء الدرس وفتح الدرس التالي"}
        </p>

        {error ? <ErrorState message={error} className="!py-2" /> : null}
      </div>

      <div className="sticky bottom-0 z-10 mt-auto w-full bg-white px-6 pb-6">
        <div className="mx-auto flex w-full max-w-md flex-col gap-2">
          {passed ? (
            <button
              type="button"
              onClick={onFinish}
              disabled={pending}
              className="focus-visible:ring-ring min-h-12 w-full rounded-[16px] bg-[#1684ff] px-4 py-3 text-base font-bold text-white outline-none focus-visible:ring-2 disabled:opacity-50"
            >
              {pending ? "جارٍ الحفظ…" : "إنهاء الدرس"}
            </button>
          ) : null}

          <button
            type="button"
            onClick={onRetry}
            className="focus-visible:ring-ring min-h-12 w-full rounded-[16px] border border-[#1684ff] bg-white px-4 py-3 text-base font-semibold text-[#1684ff] outline-none focus-visible:ring-2"
          >
            إعادة المحاولة
          </button>

          <Link
            to={backTo}
            className="py-1 text-center text-sm font-semibold text-black/50 hover:underline"
          >
            العودة لمسار التعلم
          </Link>
        </div>
      </div>
    </StudentStage>
  );
}
