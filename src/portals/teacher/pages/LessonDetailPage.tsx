import { Link, useParams } from "react-router-dom";
import { statusLabel } from "@/lib/api-format";
import { Icon, type IconName } from "@/components/icons";
import { TonePill } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { ProgressBar } from "@/components/data/ProgressBar";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import {
  useTeacherClasses,
  useTeacherClassLessons,
  useTeacherLessonDetail,
} from "@/hooks/api/useTeacher";

const num = (n: number) => formatNumber(n, "arabic");

const TILE = {
  violet: "bg-surface-violet-solid text-brand-violet",
  teal: "bg-surface-teal text-brand-teal",
  yellow: "bg-surface-yellow text-warning",
  pink: "bg-brand-pink-50 text-brand-pink",
} as const;

/**
 * Lesson hub: progress at a glance, then the three resource areas.
 *
 * The cards are real links into the video, file and quiz screens rather than
 * decorative tiles - this is the only route into those three.
 */
export default function TeacherLessonDetailPage() {
  const { classId = "", lessonId } = useParams();

  /* The route may name a lesson or only a class. Without one, the class's
     first lesson stands in - that is what the dashboard's class cards link
     to, and a lesson hub with no lesson has nothing to show. */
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

  const query = useTeacherLessonDetail(resolvedId);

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
          <li aria-current="page" className="text-foreground">
            الدرس
          </li>
        </ol>
      </nav>

      <Link
        to={`/teacher/classes/${classId}`}
        className="text-primary focus-visible:ring-ring flex items-center gap-2 self-start rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
      >
        <Icon name="arrowStart" size={16} />
        العودة للدرس
      </Link>

      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-24 rounded-md" />
            <Skeleton className="h-40 rounded-md" />
            <Skeleton className="h-48 rounded-md" />
          </div>
        }
      >
        {(data) => {
          const { lesson, progress, contentSummary } = data;
          const pct = Math.round(progress.progressPercentage);
          const stats: {
            id: string;
            label: string;
            value: number;
            note?: string;
            icon: IconName;
            tone: keyof typeof TILE;
          }[] = [
            { id: "students", label: "الطلاب", value: progress.totalStudents, icon: "parents", tone: "violet" },
            { id: "done", label: "مكتمل", value: progress.completedStudents, note: "الطلاب", icon: "success", tone: "teal" },
            { id: "active", label: "قيد التنفيذ", value: progress.inProgressStudents, note: "الطلاب", icon: "clock", tone: "yellow" },
            { id: "notStarted", label: "لم يبدأ", value: progress.notStartedStudents, note: "الطلاب", icon: "timer", tone: "pink" },
          ];

          const resources = [
            {
              id: "videos",
              title: "فيديو",
              detail: lesson.overview,
              badge: `${num(contentSummary.videosCount)} فيديو`,
              icon: "view" as IconName,
              tone: "violet" as const,
              to: `/teacher/classes/${classId}/videos/${lesson.lessonId}`,
            },
            {
              id: "files",
              title: "الملفات والمصادر",
              detail: `${num(contentSummary.filesCount)} ملفات`,
              badge: data.files[0]?.contentType ?? "—",
              icon: "resources" as IconName,
              tone: "violet" as const,
              to: `/teacher/classes/${classId}/files/${lesson.lessonId}`,
            },
            {
              id: "quiz",
              title: "اختبار الدروس",
              detail: `${num(contentSummary.quizQuestionsCount)} أسئلة`,
              badge: data.quizzes[0]?.isPublished ? "منشور" : "مسودة",
              icon: "quizzes" as IconName,
              tone: "teal" as const,
              to: `/teacher/classes/${classId}/quiz/${lesson.lessonId}`,
            },
          ];

          return (
            <>
      {/* The lesson names itself first, the actions close the row. On an RTL
          page the first child of a flex row is the *right*-hand one, so this
          order is what puts the title at the leading edge and the buttons at
          the trailing one - the same order the assignments header uses. */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="text-start">
          <div className="flex flex-wrap items-center justify-start gap-2">
            <h2 className="text-xl font-bold">{lesson.title}</h2>
            <TonePill
              tone={lesson.status === "Published" ? "success" : "warning"}
            >
              {statusLabel(lesson.status, lesson.statusText)}
            </TonePill>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {lesson.overview}
          </p>
          <p className="text-muted-foreground text-sm">
            {lesson.className} - {lesson.subjectName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Adding a resource is a screen that already exists and already
              uploads - `/videos/:lessonId` posts to
              `/lessons/{id}/videos/upload`. This button simply never pointed at
              it. The trailing chevron is dropped with the dead menu it implied:
              there is no dropdown here, it is one destination. */}
          <Button asChild>
            <Link to={`/teacher/classes/${classId}/videos/${lesson.lessonId}`}>
              <Icon name="add" size={18} />
              إضافة مصدر
            </Link>
          </Button>
          {/* No student-facing preview route exists in this portal. */}
          <Button variant="outline" disabled title="المعاينة غير متاحة حاليًا">
            <Icon name="view" size={18} />
            معاينة
          </Button>
        </div>
      </div>

      <section className="border-border bg-card rounded-md border p-5">
        <ul className="flex flex-wrap items-center justify-start gap-x-10 gap-y-4">
          {stats.map((stat) => (
            <li key={stat.id} className="flex items-center gap-3">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full",
                  TILE[stat.tone],
                )}
              >
                <Icon name={stat.icon} size={18} />
              </span>
              <div className="text-start">
                <p className="text-sm font-medium">{stat.label}</p>
                <p className="text-muted-foreground text-xs tabular-nums">
                  {num(stat.value)}
                  {stat.note ? ` ${stat.note}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div className="border-border mt-4 border-t pt-4">
          {/* Label leads, figure trails - so the heading sits at the reading
              edge and the percentage closes the row, rather than the other way
              round. */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-start">
              <p className="text-base font-semibold">تقدم الدرس</p>
              <p className="text-muted-foreground text-sm tabular-nums">
                {"الطلاب المكتملون"} {num(progress.completedStudents)} /{" "}
                {num(progress.totalStudents)}
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums">{num(pct)}٪</span>
          </div>

          <ProgressBar
            value={pct}
            className="mt-2"
            label={`تقدم الدرس ${num(pct)}٪`}
          />
        </div>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {resources.map((resource) => (
          <li key={resource.id}>
            <Link
              to={resource.to}
              className="border-border hover:border-primary focus-visible:ring-ring bg-card flex h-full flex-col gap-3 rounded-md border p-5 transition-colors outline-none focus-visible:ring-2"
            >
              {/* The card's own icon identifies it, so it leads; the overflow
                  affordance is trailing chrome and closes the row. Listed the
                  other way round the tile landed at the card's far edge and the
                  three cards read as mirrored. */}
              <div className="flex items-start justify-between gap-2">
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-sm",
                    TILE[resource.tone],
                  )}
                >
                  <Icon name={resource.icon} size={26} />
                </span>
                <Icon
                  name="more"
                  size={18}
                  className="text-muted-foreground"
                />
              </div>

              <div className="text-start">
                <h3 className="text-base font-semibold">{resource.title}</h3>
                <p className="text-muted-foreground mt-0.5 text-sm">
                  {resource.detail}
                </p>
              </div>

              <div className="mt-auto flex justify-end">
                <TonePill tone={resource.id === "quiz" ? "success" : "info"}>
                  {resource.badge}
                </TonePill>
              </div>
            </Link>
          </li>
        ))}
      </ul>
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
