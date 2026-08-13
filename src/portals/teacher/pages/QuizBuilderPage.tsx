import { useMemo, useRef, useState } from "react";
import { statusLabel } from "@/lib/api-format";
import { Link, useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import { TonePill } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import {
  QUESTION_TYPES,
  questionTypeLabel,
} from "@/lib/quiz-question-types";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { teacherService } from "@/services/teacher.service";
import {
  useAddQuizQuestion,
  usePublishQuiz,
  useTeacherClasses,
  useTeacherClassLessons,
  useTeacherLessonQuiz,
} from "@/hooks/api/useTeacher";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/api/queryKeys";

/**
 * A question while it is being edited.
 *
 * `id` is the API's `questionId`; `answerIds` keeps each option's own id so
 * a save updates the existing answers rather than replacing the set.
 */
interface QuizQuestion {
  id: number;
  text: string;
  kind: string;
  points: number;
  options: string[];
  answerIds: (number | null)[];
  correctIndex: number;
}

const num = (n: number) => formatNumber(n, "arabic");

/**
 * Quiz builder: the question list selects, the editor edits.
 *
 * The list is a radio group - exactly one question is being edited at a time -
 * and the answer choices are a native radio group, so "which option is correct"
 * is a single selection the browser enforces rather than four independent
 * buttons that could all end up marked.
 */
export default function TeacherQuizBuilderPage() {
  const { classId = "", lessonId } = useParams();
  const queryClient = useQueryClient();

  /* As on the lesson hub: the route may name a lesson or only a class, and
     without one the class's first lesson stands in. */
  const classes = useTeacherClasses();
  const match = (classes.data?.classes ?? []).find(
    (c) => String(c.schoolClassId) === classId,
  );
  const classLessons = useTeacherClassLessons(
    lessonId ? undefined : match?.schoolClassId,
    lessonId ? undefined : match?.subjectId,
  );
  const resolvedId = lessonId
    ? Number(lessonId)
    : classLessons.data?.lessons[0]?.lessonId;

  const quizQuery = useTeacherLessonQuiz(resolvedId);
  const publish = usePublishQuiz(resolvedId ?? 0);
  const addQuestion = useAddQuizQuestion(resolvedId);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [tab, setTab] = useState("questions");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const adding = useRef(false);

  /* The quiz as the API sends it, in the shape the editor works in. */
  const loadedQuizId = quizQuery.data?.quiz?.quizId ?? null;
  const serverQuestions = useMemo<QuizQuestion[]>(
    () =>
      (quizQuery.data?.quiz?.questions ?? []).map((q) => ({
        id: q.questionId,
        text: q.questionText,
        kind: q.questionType,
        points: q.mark,
        options: q.answers.map((a) => a.answerText),
        answerIds: q.answers.map((a) => a.answerId),
        correctIndex: Math.max(
          0,
          q.answers.findIndex((a) => a.isCorrect),
        ),
      })),
    [quizQuery.data],
  );

  /* Seeding happens during render rather than in an effect: an effect would
     paint one frame of an empty editor first, and switching lessons would
     flash the previous quiz's questions before the reset landed. */
  const [seededQuizId, setSeededQuizId] = useState<number | null>(null);
  if (loadedQuizId !== null && loadedQuizId !== seededQuizId) {
    setSeededQuizId(loadedQuizId);
    setQuestions(serverQuestions);
    setActiveId(serverQuestions[0]?.id ?? null);
  }

  const meta = quizQuery.data;
  const active = questions.find((q) => q.id === activeId) ?? questions[0];
  const activeIndex = questions.findIndex((q) => q.id === active?.id);

  const update = (patch: Partial<QuizQuestion>) =>
    setQuestions((prev) =>
      prev.map((q) => (q.id === active?.id ? { ...q, ...patch } : q)),
    );

  const updateOption = (index: number, value: string) =>
    update({
      options: active.options.map((o, i) => (i === index ? value : o)),
    });

  const removeOption = (index: number) =>
    update({
      options: active.options.filter((_, i) => i !== index),
      answerIds: active.answerIds.filter((_, i) => i !== index),
      correctIndex:
        active.correctIndex === index
          ? 0
          : active.correctIndex > index
            ? active.correctIndex - 1
            : active.correctIndex,
    });

  /** Persist the question being edited, then refetch the quiz. */
  const saveActive = async () => {
    if (!active || !resolvedId) return;
    setSaving(true);
    setSaveError(null);
    try {
      await teacherService.updateQuizQuestion(active.id, {
        questionText: active.text,
        questionType: active.kind,
        mark: active.points,
        answers: active.options.map((text, i) => ({
          id: active.answerIds[i] ?? null,
          answerText: text,
          isCorrect: i === active.correctIndex,
        })),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.quiz(resolvedId),
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "تعذر حفظ السؤال");
    } finally {
      setSaving(false);
    }
  };

  /**
   * Add a question.
   *
   * The API creates it, not the editor: a question only has a `questionId` -
   * and its answers only have `answerId`s - once the server has made them, and
   * every later edit is keyed on those. So a blank multiple-choice question is
   * posted, the quiz refetched, and the new one selected.
   */
  const addBlankQuestion = async () => {
    if (!resolvedId) return;
    /* Two clicks in the same tick both got through `isPending` and created two
       questions on the server. The latch is read and set synchronously, so only
       the first one posts. */
    if (adding.current) return;
    adding.current = true;
    try {
      await addOneQuestion();
    } finally {
      adding.current = false;
    }
  };

  const addOneQuestion = async () => {
    const created = await addQuestion.mutateAsync({
      questionText: "سؤال جديد",
      questionType: "MultipleChoice",
      mark: 1,
      answers: [
        { id: null, answerText: "الخيار الأول", isCorrect: true },
        { id: null, answerText: "الخيار الثاني", isCorrect: false },
      ],
    });
    // Re-seed on the refetched quiz, then select whatever it added last.
    setSeededQuizId(null);
    const id = (created as { questionId?: number } | null)?.questionId;
    if (typeof id === "number") setActiveId(id);
  };

  const removeQuestion = async (questionId: number) => {
    if (!resolvedId) return;
    setSaveError(null);
    // Optimistic: the row goes straight away, and comes back if the delete
    // turns out to have failed.
    setQuestions((prev) => prev.filter((x) => x.id !== questionId));
    try {
      await teacherService.deleteQuizQuestion(questionId);
    } catch (error) {
      /* Report the failure rather than swallowing it: the question is already
         gone from the local list, so a silent error leaves the editor showing a
         quiz the server still has the question in. */
      setSaveError(error instanceof Error ? error.message : "تعذر حذف السؤال");
    } finally {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.teacher.lesson.quiz(resolvedId),
      });
      /* Re-seed off whatever the server actually holds. Without this the guard
         below only re-seeds when the quiz *id* changes, so a refetch of the
         same quiz - after any add, edit or delete - was ignored and the editor
         kept showing its own stale copy. */
      setSeededQuizId(null);
    }
  };

  /* Pending only counts while a request is in flight: with no lesson to
     resolve the quiz query stays switched off, and reading that as loading
     would leave the skeleton up for good. */
  if (quizQuery.isPending && quizQuery.fetchStatus !== "idle") {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-6 w-72" />
        <Skeleton className="h-24 rounded-md" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-md" />
          <Skeleton className="h-96 rounded-md" />
        </div>
      </div>
    );
  }

  const quizFailure = queryFailure(quizQuery);
  if (quizFailure) {
    return <ErrorState message={quizFailure.message} />;
  }

  if (!meta?.quiz) {
    return <EmptyState message="لا يوجد اختبار لهذا الدرس بعد" />;
  }

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="مسار التنقل" className="text-muted-foreground text-sm">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/teacher" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الرئيسية
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link to="/teacher/classes" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الفصول
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link
              to={`/teacher/classes/${classId}/lesson/${meta.lesson.lessonId}`}
              className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2"
            >
              {meta.lesson.title}
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-foreground">
            {meta.quiz.title}
          </li>
        </ol>
      </nav>

      <Link
        to={`/teacher/classes/${classId}/lesson/${meta.lesson.lessonId}`}
        className="text-primary focus-visible:ring-ring flex items-center gap-2 self-start rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
      >
        <Icon name="arrowStart" size={16} />
        العودة لتفاصيل الدرس
      </Link>

      {/* Icon, then the quiz's own name and status, then the action that closes
          the row. First child of a flex row is the right-hand one here, so this
          is the order that reads from the leading edge inwards - and it matches
          the lesson hub, where the title leads and its pill trails. */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="bg-surface-violet-solid text-brand-violet flex size-12 shrink-0 items-center justify-center rounded-sm">
            <Icon name="quizzes" size={24} />
          </span>
          <div className="text-start">
            <div className="flex flex-wrap items-center justify-start gap-2">
              <h2 className="text-xl font-semibold">{meta.quiz.title}</h2>
              <TonePill tone={meta.quiz.isPublished ? "success" : "warning"}>
                {statusLabel(meta.quiz.status, meta.quiz.statusText)}
              </TonePill>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              {meta.lesson.className} - {meta.lesson.subjectName} -{" "}
              {meta.lesson.title}
            </p>
          </div>
        </div>

        <Button
          disabled={publish.isPending || meta.quiz.isPublished}
          onClick={() => publish.mutate(meta.quiz!.quizId)}
        >
          <Icon name="announcements" size={18} />
          {meta.quiz.isPublished
            ? "منشور"
            : publish.isPending
              ? "جارٍ النشر…"
              : "نشر الاختبار"}
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="questions">
            {`الأسئلة (${num(questions.length)})`}
          </TabsTrigger>
          <TabsTrigger value="settings">الاعدادات</TabsTrigger>
          <TabsTrigger value="results">النتائج</TabsTrigger>
        </TabsList>
      </Tabs>

      {tab !== "questions" ? (
        <p className="text-muted-foreground border-border rounded-md border py-16 text-center">
          {tab === "settings"
            ? "إعدادات الاختبار غير متاحة بعد"
            : "النتائج غير متاحة بعد"}
        </p>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className="border-border bg-card flex flex-col gap-3 rounded-md border p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold">
                {`الأسئلة (${num(questions.length)})`}
              </h3>
              <Button
                variant="outline"
                size="sm"
                disabled={addQuestion.isPending}
                onClick={() => void addBlankQuestion()}
              >
                <Icon name="add" size={16} />
                {addQuestion.isPending ? "جارٍ الإضافة…" : "إضافة أسئلة"}
              </Button>
            </div>

            <ul
              role="radiogroup"
              aria-label="أسئلة الاختبار"
              className="flex flex-col gap-2"
            >
              {questions.map((q, i) => {
                const isActive = q.id === active.id;
                return (
                  <li key={q.id}>
                    <div
                      className={cn(
                        "flex items-center gap-2 rounded-sm border p-3",
                        isActive
                          ? "border-primary bg-surface-violet/40"
                          : "border-border",
                      )}
                    >
                      {/* Number, then the question, then its two controls. The
                          counter is what the eye lands on first, so it leads;
                          written last it was pushed to the trailing edge and
                          the row read backwards. */}
                      <span className="border-border text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums">
                        {num(i + 1)}
                      </span>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => setActiveId(q.id)}
                        className="min-w-0 flex-1 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xs"
                      >
                        <span className="block truncate text-sm font-medium">
                          {q.text}
                        </span>
                        <span className="text-muted-foreground block text-xs">
                          {questionTypeLabel(q.kind)} · {`${num(q.points)} درجة`}
                        </span>
                      </button>

                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`تعديل السؤال ${num(i + 1)}`}
                        onClick={() => setActiveId(q.id)}
                      >
                        <Icon name="edit" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="text-destructive"
                        aria-label={`حذف السؤال ${num(i + 1)}`}
                        onClick={() => void removeQuestion(q.id)}
                      >
                        <Icon name="delete" />
                      </Button>
                    </div>
                  </li>
                );
              })}
              {questions.length === 0 ? (
                <li className="text-muted-foreground py-10 text-center text-sm">
                  لا توجد أسئلة بعد
                </li>
              ) : null}
            </ul>
          </section>

          {questions.length > 0 ? (
            <section className="border-border bg-card flex flex-col gap-4 rounded-md border p-4">
              <h3 className="text-start text-base font-semibold">
                {`تعديل السؤال ${num(activeIndex + 1)}`}
              </h3>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="question-text"
                  className="flex items-center gap-1 text-start text-sm font-medium"
                >
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                  نص السؤال
                </label>
                <Textarea
                  id="question-text"
                  value={active.text}
                  onChange={(e) => update({ text: e.target.value })}
                  className="min-h-20"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">نوع السؤال</label>
                  <Select
                    value={active.kind}
                    onValueChange={(v) => update({ kind: v })}
                  >
                    <SelectTrigger className="w-full" aria-label="نوع السؤال">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUESTION_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="question-points"
                    className="flex items-center gap-1 text-sm font-medium"
                  >
                    <span className="text-destructive" aria-hidden>
                      *
                    </span>
                    الدرجات
                  </label>
                  <Input
                    id="question-points"
                    inputMode="numeric"
                    value={String(active.points)}
                    onChange={(e) =>
                      update({ points: Number(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 flex items-center gap-1 text-sm font-medium">
                  <span className="text-destructive" aria-hidden>
                    *
                  </span>
                  الخيارات
                </legend>

                {active.options.map((option, i) => (
                  /* Pick, read, label, remove - in that order from the leading
                     edge. The radio was written last, which put the control
                     that chooses the answer at the far end of the row and the
                     delete button under the reader's thumb. */
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={i === active.correctIndex}
                      onChange={() => update({ correctIndex: i })}
                      aria-label={`تعيين الخيار ${num(i + 1)} كإجابة صحيحة`}
                      className="accent-primary focus-visible:ring-ring size-4 shrink-0 rounded-xs outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                    />

                    <Input
                      value={option}
                      onChange={(e) => updateOption(i, e.target.value)}
                      aria-label={`نص الخيار ${num(i + 1)}`}
                      className="flex-1"
                    />

                    {i === active.correctIndex ? (
                      <TonePill tone="success">الإجابة الصحيحة</TonePill>
                    ) : null}

                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="text-destructive"
                      aria-label={`حذف الخيار ${num(i + 1)}`}
                      onClick={() => removeOption(i)}
                      disabled={active.options.length <= 2}
                    >
                      <Icon name="delete" />
                    </Button>
                  </div>
                ))}
              </fieldset>

              {saveError ? (
                <ErrorState message={saveError} className="py-2" />
              ) : null}

              {/* Cancel then save, grouped at the trailing edge - the order and
                  placement every form dialog in the product uses. Spread apart
                  by `justify-between` the pair read as two unrelated controls
                  at opposite ends of the panel. */}
              <div className="flex items-center justify-end gap-2">
                <Button variant="ghost" onClick={() => void quizQuery.refetch()}>
                  إلغاء
                </Button>
                <Button disabled={saving} onClick={() => void saveActive()}>
                  <Icon name="announcements" size={16} />
                  {saving ? "جارٍ الحفظ…" : "حفظ السؤال"}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
