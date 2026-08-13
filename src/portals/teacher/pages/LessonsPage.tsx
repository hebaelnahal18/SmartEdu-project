import { useMemo, useState } from "react";
import { statusLabel } from "@/lib/api-format";
import { Link, useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import { TonePill } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { EmptyState } from "@/components/data/EmptyState";
import {
  useTeacherClasses,
  useTeacherClassLessons,
} from "@/hooks/api/useTeacher";
import { CreateLessonDialog } from "@/portals/teacher/components/CreateLessonDialog";

const num = (n: number) => formatNumber(n, "arabic");

/** Thumbnail tints, cycled by position - the API sends no per-lesson colour. */
const THUMB = [
  "bg-surface-yellow text-warning",
  "bg-surface-teal text-brand-teal",
  "bg-surface-violet text-brand-violet",
  "bg-brand-pink-50 text-brand-pink",
] as const;

/**
 * Lessons within a class.
 *
 * The route names the class; the subject comes from the teacher's own class
 * list, because the lessons endpoint is keyed by both
 * (`/classes/{id}/subjects/{id}/lessons`) and the URL carries only the class.
 */
export default function TeacherLessonsPage() {
  const { classId } = useParams();
  const wanted = Number(classId);

  const classes = useTeacherClasses();
  const match = useMemo(
    () =>
      (classes.data?.classes ?? []).find((c) => c.schoolClassId === wanted) ??
      classes.data?.classes[0],
    [classes.data, wanted],
  );

  const lessonsQuery = useTeacherClassLessons(
    match?.schoolClassId,
    match?.subjectId,
  );

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [creating, setCreating] = useState(false);

  /* The signed-in teacher's own id. `/classes` reports it; the auth store does
     not - its `id` is the AppUser id from the token, which is a different
     number and is not what `LessonCreateDto.teacherId` means. */
  const teacherId = classes.data?.teacher.teacherId;

  const lessons = useMemo(() => {
    const all = lessonsQuery.data?.lessons ?? [];
    const term = query.trim();
    return all.filter(
      (l) =>
        (status === "all" || l.status === status) &&
        (term === "" || l.title.includes(term) || l.overview.includes(term)),
    );
  }, [lessonsQuery.data, query, status]);

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="مسار التنقل" className="text-muted-foreground text-sm">
        <ol className="flex items-center gap-2">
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
        </ol>
      </nav>

      <Link
        to="/teacher/classes"
        className="text-primary focus-visible:ring-ring flex items-center gap-2 self-start rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
      >
        <Icon name="arrowStart" size={16} />
        العودة للفصل
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="text-start">
          <h2 className="text-xl font-semibold">الدروس</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {match ? `${match.className} - ${match.subjectName}` : "…"}
          </p>
        </div>
        {/* `POST /api/Lessons`. Held back until the class, the subject and the
            teacher's own id have all arrived: the body carries all three, and
            there is nothing to post a lesson against without them. */}
        <Button
          onClick={() => setCreating(true)}
          disabled={!match || !teacherId}
          title={
            !match || !teacherId
              ? "جارٍ تحميل بيانات الفصل…"
              : undefined
          }
        >
          <Icon name="add" />
          إضافة دروس
        </Button>
      </div>

      {/* Mounted only once the pair and the teacher id are real, so the dialog
          can take them as plain numbers rather than defending against
          undefined on every field. */}
      {match && teacherId ? (
        <CreateLessonDialog
          open={creating}
          onOpenChange={setCreating}
          teacherId={teacherId}
          schoolClassId={match.schoolClassId}
          subjectId={match.subjectId}
          className={match.className}
          subjectName={match.subjectName}
          lessons={lessonsQuery.data?.lessons ?? []}
        />
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {/* Decoration beside the status filter that actually works - there is
            no second set of options behind it. */}
        <Button
          variant="ghost"
          size="icon-sm"
          disabled
          aria-label="خيارات التصفية"
          title="لا توجد خيارات تصفية إضافية"
        >
          <Icon name="filter" />
        </Button>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-36" aria-label="حالة الدرس">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الحالات</SelectItem>
            <SelectItem value="Published">منشور</SelectItem>
            <SelectItem value="Draft">مسودة</SelectItem>
          </SelectContent>
        </Select>

        <div className="relative min-w-64 flex-1">
          <Icon
            name="search"
            size={18}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث في الدروس..."
            className="pe-11"
            aria-label="بحث في الدروس"
          />
        </div>
      </div>

      <QueryBoundary
        query={lessonsQuery}
        fallback={
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-32 rounded-md" />
            ))}
          </div>
        }
      >
        {(data) => (
          <>
            {lessons.length === 0 ? (
              <EmptyState message="لا توجد دروس مطابقة" />
            ) : (
              <ul className="flex flex-col gap-3">
                {lessons.map((lesson, i) => (
                  <li
                    key={lesson.lessonId}
                    className="border-border hover:border-primary flex flex-wrap items-center gap-4 rounded-md border p-4 transition-colors"
                  >
                    {/* Placeholder for the lesson artwork in the frame. */}
                    <div
                      className={cn(
                        "flex aspect-[4/3] w-28 shrink-0 items-center justify-center overflow-hidden rounded-sm",
                        THUMB[i % THUMB.length],
                      )}
                      aria-hidden
                    >
                      {lesson.imageUrl ? (
                        <img
                          src={lesson.imageUrl}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : (
                        <Icon name="lessons" size={28} />
                      )}
                    </div>

                    <div className="min-w-56 flex-1 text-start">
                      <h3 className="text-base font-semibold">
                        {lesson.title}
                      </h3>
                      <p className="text-muted-foreground mt-0.5 text-sm">
                        {lesson.overview}
                      </p>

                      <div className="text-muted-foreground mt-2 flex flex-wrap items-center justify-start gap-x-5 gap-y-1 text-xs">
                        <span className="flex items-center gap-1.5">
                          <Icon name="students" size={14} />
                          {`${num(lesson.studentsCount)} طالب`}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Icon name="clock" size={14} />
                          {`${num(Math.round(lesson.progressPercentage))}٪ إنجاز`}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Icon name="resources" size={14} />
                          {`${num(lesson.resourcesCount)} مصادر`}
                        </span>
                      </div>
                    </div>

                    <TonePill
                      tone={
                        lesson.status === "Published" ? "success" : "warning"
                      }
                    >
                      {statusLabel(lesson.status, lesson.statusText)}
                    </TonePill>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      aria-label={`فتح ${lesson.title}`}
                    >
                      <Link
                        to={`/teacher/classes/${lesson.schoolClassId}/lesson/${lesson.lessonId}`}
                      >
                        {"فتح الدرس"}
                        {/* Trailing on a forward action, so it aims forward. */}
                        <Icon name="chevronEnd" size={14} />
                      </Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-muted-foreground text-sm">
              {`عرض ${num(lessons.length)} من أصل ${num(data.totalLessons)} دروس`}
            </p>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
