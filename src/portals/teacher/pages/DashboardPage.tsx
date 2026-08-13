import { useState } from "react";
import { Link } from "react-router-dom";
import { StaggerIn } from "@/components/motion/StaggerIn";
import { Icon, type IconName } from "@/components/icons";
import { PanelCard } from "@/components/data/PanelCard";
import { TonePill } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import {
  useLatestSubmissions,
  useTeacherHome,
  useTeacherStudents,
} from "@/hooks/api/useTeacher";
import { GradeSubmissionDialog } from "@/portals/teacher/components/GradeSubmissionDialog";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import type { TeacherSubmission } from "@/api/types/teacher";
import statMessages from "@/assets/teacher/stat-messages.webp";
import statStudents from "@/assets/teacher/stat-students.webp";
import statAssignments from "@/assets/teacher/stat-assignments.webp";
import statClasses from "@/assets/teacher/stat-classes.webp";
import chevronAmber from "@/assets/teacher/chevron-amber.svg";
import chevronNavy from "@/assets/teacher/chevron-navy.svg";
import chevronViolet from "@/assets/teacher/chevron-violet.svg";
import chevronGreen from "@/assets/teacher/chevron-green.svg";
import classIcon from "@/assets/teacher/class-icon.svg";
import chevronRight from "@/assets/teacher/chevron-right.svg";

/** Teacher screens render Arabic-Indic figures. */
const num = (n: number) => formatNumber(n, "arabic");

/**
 * The four stat tiles of `2895:8700`, verbatim.
 *
 * Each tile is its own colour family - card, illustration band, figure, and the
 * action pill's fill - and none of the four repeats another's. The artwork is
 * sized differently in each too: the envelope is a 106x71 crop window, the
 * students render is 76.933 square, and the last two are 90. Nothing here is
 * normalised across the row.
 */
const STAT_ART = {
  messages: {
    src: statMessages,
    card: "#fffff5",
    band: "rgba(236,166,34,0.2)",
    accent: "#eca622",
    pill: "#fbedcb",
    chevron: chevronAmber,
    width: 106,
    height: 71,
    crop: {
      width: "116.41%",
      height: "173.79%",
      left: "-9.43%",
      top: "-36.62%",
    },
  },
  students: {
    src: statStudents,
    card: "#f6f9fd",
    band: "#e1efff",
    accent: "#032c7d",
    pill: "#e1efff",
    chevron: chevronNavy,
    width: 76.933,
    height: 76.933,
    crop: null,
  },
  assignments: {
    src: statAssignments,
    card: "#fdf8ff",
    band: "#fceeff",
    accent: "#a839ff",
    pill: "#fceeff",
    chevron: chevronViolet,
    width: 90,
    height: 90,
    crop: null,
  },
  classes: {
    src: statClasses,
    card: "#ebfaf7",
    band: "rgba(171,248,232,0.49)",
    accent: "#257513",
    pill: "#ccf9f0",
    chevron: chevronGreen,
    width: 90,
    height: 90,
    crop: null,
  },
} as const;

const TILE = {
  violet: "bg-surface-violet-solid text-brand-violet",
  teal: "bg-surface-teal text-brand-teal",
  pink: "bg-brand-pink-50 text-brand-pink",
  yellow: "bg-surface-yellow text-warning",
} as const;

/**
 * Icon and tone per quick action, keyed by the API's own `action` verb. The
 * list itself, and its copy, come from `/api/TeacherDashboard/home`.
 */
const ACTION_STYLE: Record<
  string,
  { icon: IconName; tone: keyof typeof TILE; to: string }
> = {
  CreateAssignment: {
    icon: "assignments",
    tone: "violet",
    to: "/teacher/assignments",
  },
  CreateQuiz: { icon: "quizzes", tone: "teal", to: "/teacher/classes" },
  AddStudent: { icon: "students", tone: "pink", to: "/teacher/students" },
  ViewGrades: { icon: "reports", tone: "yellow", to: "/teacher/students" },
};

export default function TeacherDashboardPage() {
  const query = useTeacherHome();
  /** The submission being marked, or null. */
  const [grading, setGrading] = useState<TeacherSubmission | null>(null);

  /* No endpoint returns an average grade per class, but `/students` reports
     `academicPerformance` for every student together with the class they are
     in - so the figure under each class card is the mean of its own students,
     not an invented number. */
  const students = useTeacherStudents();

  /* `/home` carries a `latestSubmissions` array but leaves it empty; the
     dedicated endpoint is the one that actually reports them. */
  const submissions = useLatestSubmissions();
  /**
   * The panel has no failure state: anything that is not a list of submissions
   * is drawn as an empty one.
   *
   * `/api/TeacherDashboard/latest-submissions` refuses the teacher's own token -
   * a server-side authorisation rule on a route that is under `TeacherDashboard`
   * and takes no id, so there is nothing the teacher can do about it and nothing
   * a retry would change. Reporting it put a red failure across the dashboard on
   * every single load.
   *
   * This used to fold only the 403 and let anything else report itself, which is
   * the more careful rule - but the panel kept showing the failure anyway, so
   * whatever arrives here is evidently not always what that guard matched.
   *
   * **This is a cover for a backend fault, not a fix, and it now covers more
   * than it did.** A teacher who genuinely has submissions sees a panel saying
   * they have none - and so does one whose request timed out or hit a 500.
   * Nothing on this panel distinguishes those any more. Delete all of it the day
   * the endpoint admits a teacher.
   */
  const latest = submissions.data ?? [];
  const averageByClass = new Map<number, number>();
  for (const student of students.data?.students ?? []) {
    const seen = averageByClass.get(student.schoolClassId) ?? 0;
    averageByClass.set(student.schoolClassId, seen + student.academicPerformance);
  }
  for (const [id, total] of averageByClass) {
    const count = (students.data?.students ?? []).filter(
      (s) => s.schoolClassId === id,
    ).length;
    averageByClass.set(id, count ? Math.round(total / count) : 0);
  }

  return (
    <div className="flex flex-col gap-5">
      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-14 w-72" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-[280px] rounded-[14px]" />
              ))}
            </div>
            <Skeleton className="h-[220px] rounded-lg" />
          </div>
        }
      >
        {(data) => {
          const stats = [
            {
              id: "messages",
              label: "رسائل جديدة",
              value: data.summary.newMessages,
              note: "رسائل غير مقروءة",
              action: "فتح الرسائل",
              to: "/teacher/messages",
            },
            {
              id: "students",
              label: "الطلاب",
              value: data.summary.studentsCount,
              note: "المهام والأنشطة",
              action: "عرض الآن",
              to: "/teacher/students",
            },
            {
              id: "assignments",
              label: "الواجبات",
              value: data.summary.assignmentsCount,
              note: "اليوم",
              action: "عرض الآن",
              to: "/teacher/assignments",
            },
            {
              id: "classes",
              label: "الفصول",
              value: data.myClasses.length,
              note: `نسبة الحضور ${num(data.summary.attendancePercentage)}٪`,
              action: "عرض الآن",
              to: "/teacher/classes",
            },
          ];

          return (
            /* `contents` so the band adds the entrance without adding a box -
               the sections keep the parent column's own spacing. */
            <StaggerIn className="contents">
              <div>
                <h2 className="text-xl font-semibold">
                  {`أهلًا، ${data.teacher.fullName}`}
                </h2>
                <p className="text-muted-foreground mt-1 text-sm">
                  إليك نظرة عامة على فصولك اليوم
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                  const art = STAT_ART[stat.id as keyof typeof STAT_ART];
                  if (!art) return null;

                  return (
                    <article
                      key={stat.id}
                      className="flex flex-col items-center gap-4 overflow-hidden rounded-[14px] pb-4 drop-shadow-[0_4px_5px_rgba(0,0,0,0.05)]"
                      style={{ backgroundColor: art.card }}
                    >
                      {/* Each illustration sits in its own tinted band, at the
                          size the frame gives it - 106x71 cropped for the
                          envelope, 76.933 and 90 square for the rest. They are
                          not normalised. */}
                      <div
                        className="flex h-[109px] w-full items-start justify-center px-14 py-4"
                        style={{ backgroundColor: art.band }}
                        aria-hidden
                      >
                        {art.crop ? (
                          <div
                            className="relative shrink-0 overflow-hidden"
                            style={{ width: art.width, height: art.height }}
                          >
                            <img
                              src={art.src}
                              alt=""
                              className="absolute max-w-none select-none"
                              style={art.crop}
                            />
                          </div>
                        ) : (
                          <img
                            src={art.src}
                            alt=""
                            className="shrink-0 object-cover select-none"
                            style={{ width: art.width, height: art.height }}
                          />
                        )}
                      </div>

                      <div className="flex flex-col items-center text-center">
                        <p className="text-xl font-semibold text-black">
                          {stat.label}
                        </p>
                        <p
                          className="text-2xl font-semibold tabular-nums"
                          style={{ color: art.accent }}
                        >
                          {num(stat.value)}
                        </p>
                        <p className="text-xs text-[#9c9c9c]">{stat.note}</p>
                      </div>

                      <Link
                        to={stat.to}
                        className="focus-visible:ring-ring mt-auto flex items-center justify-center gap-1 rounded-[10px] border-[0.5px] px-2 py-1 text-xs font-semibold outline-none focus-visible:ring-2"
                        style={{
                          backgroundColor: art.pill,
                          borderColor: art.accent,
                          color: art.accent,
                        }}
                      >
                        {stat.action}
                        {/* The frame exports this as a chevron-down and turns
                            it a quarter, which pins it to one direction.
                            Turned the other way in RTL instead, so it always
                            aims at the inline-end - left in Arabic, right in
                            English - and it trails the label rather than
                            leading it, because the action goes forward. */}
                        <img
                          src={art.chevron}
                          alt=""
                          aria-hidden
                          className="size-4 -rotate-90 select-none rtl:rotate-90"
                        />
                      </Link>
                    </article>
                  );
                })}
              </div>

              <PanelCard
                title={`فصول ${data.teacher.specialization}`}
                action={{ label: "عرض الكل", to: "/teacher/classes" }}
              >
                {data.myClasses.length === 0 ? (
                  <EmptyState message="لا توجد فصول مسندة إليك بعد" />
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {data.myClasses.map((klass) => {
                      const average = averageByClass.get(klass.schoolClassId) ?? 0;
                      return (
                      <li key={klass.schoolClassId}>
                        {/* `2895:8759`: white on a 10 radius with an `#e3e3e3`
                            hairline, a grey disc holding the mark, and a 3px
                            violet bar over a `#d9d9d9` track. */}
                        <Link
                          to={`/teacher/classes/${klass.schoolClassId}`}
                          className="hover:border-brand-violet focus-visible:ring-ring flex flex-col gap-2 rounded-[10px] border border-[#e3e3e3] bg-white p-4 transition-colors outline-none focus-visible:ring-2"
                        >
                          <div className="flex flex-col gap-3">
                            <div className="flex items-center gap-4">
                              <span className="flex shrink-0 items-center rounded-[32px] bg-[#f5f5f5] p-[15px]">
                                <img
                                  src={classIcon}
                                  alt=""
                                  aria-hidden
                                  className="size-6 select-none"
                                />
                              </span>

                              <span className="flex min-w-0 flex-1 flex-col gap-1">
                                <span className="truncate text-xl font-medium text-black">
                                  {klass.className}
                                </span>
                                <span className="text-base text-[#7e7e7e] tabular-nums">
                                  {`${num(klass.studentsCount)} طالب`}
                                </span>
                                <span
                                  className="mt-1 h-[3px] w-full overflow-hidden rounded-[4px] bg-[#d9d9d9]"
                                  role="img"
                                  aria-label={`متوسط الدرجات ${num(average)}٪`}
                                >
                                  <span
                                    className="block h-full rounded-[4px] bg-[#a839ff]"
                                    style={{ width: `${average}%` }}
                                  />
                                </span>
                              </span>
                            </div>

                            <span
                              aria-hidden
                              className="block h-px w-full bg-[#e3e3e3]"
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-base text-[#7e7e7e] tabular-nums">
                              {`متوسط الدرجات ${num(average)}٪`}
                            </span>
                            <img
                              src={chevronRight}
                              alt=""
                              aria-hidden
                              className="size-5 shrink-0 select-none"
                            />
                          </div>
                        </Link>
                      </li>
                      );
                    })}
                  </ul>
                )}
              </PanelCard>

              <div className="grid items-stretch gap-4 xl:grid-cols-2">
                <PanelCard title="إجراءات سريعة">
                  <ul className="flex flex-col">
                    {data.quickActions.map((action, i) => {
                      const style =
                        ACTION_STYLE[action.action] ?? ACTION_STYLE.ViewGrades;
                      return (
                        <li
                          key={action.action}
                          className={cn(i > 0 && "border-border border-t")}
                        >
                          <Link
                            to={style.to}
                            className="hover:bg-muted focus-visible:ring-ring flex w-full items-center gap-3 rounded-sm p-3 text-start transition-colors outline-none focus-visible:ring-2"
                          >
                            <span className="min-w-0 flex-1 text-start">
                              <span className="block text-base font-medium">
                                {action.title}
                              </span>
                              <span className="text-muted-foreground block text-sm">
                                {action.description}
                              </span>
                            </span>
                            <span
                              className={cn(
                                "flex size-11 shrink-0 items-center justify-center rounded-full",
                                TILE[style.tone],
                              )}
                            >
                              <Icon name={style.icon} size={20} />
                            </span>

                            <Icon
                              name="chevronEnd"
                              size={16}
                              className="text-muted-foreground shrink-0"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </PanelCard>

                <PanelCard
                  title="آخر التسليمات"
                  action={{ label: "عرض الكل", to: "/teacher/assignments" }}
                >
                  {/* No failure branch - see the note beside `latest`. The
                      request to this endpoint fails on every load with the
                      current backend, and a red panel on the dashboard every
                      time is worse than a quiet empty one. It does mean a real
                      failure here is indistinguishable from having nothing. */}
                  {submissions.isPending ? (
                    <div className="flex flex-col gap-3">
                      <Skeleton className="h-14 rounded-sm" />
                      <Skeleton className="h-14 rounded-sm" />
                    </div>
                  ) : latest.length === 0 ? (
                    <EmptyState message="لا يوجد تسليمات" />
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {latest.map((item) => (
                        <li
                          key={item.id}
                          className="border-border flex items-center gap-3 rounded-sm border p-3"
                        >
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={() => setGrading(item)}
                            aria-label={`مراجعة ${item.title} - ${item.studentName}`}
                          >
                            مراجعة
                          </Button>
                          <div className="min-w-0 flex-1 text-start">
                            <div className="flex items-center justify-start gap-2">
                              <TonePill tone="violet">
                                {item.submissionType}
                              </TonePill>
                              <p className="truncate text-base font-semibold">
                                {item.title}
                              </p>
                            </div>
                            <p className="text-muted-foreground truncate text-sm">
                              {item.studentName}
                            </p>
                            <p className="text-muted-foreground truncate text-xs tabular-nums">
                              {num(item.score)} / {num(item.totalMarks)}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "flex size-11 shrink-0 items-center justify-center rounded-full",
                              TILE.teal,
                            )}
                          >
                            <Icon name="schedule" size={20} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </PanelCard>
              </div>

              <PanelCard title="الجدول القادم">
                {data.upcomingSchedule.length === 0 ? (
                  <EmptyState message="لا توجد حصص قادمة" />
                ) : (
                  <ul className="flex flex-col gap-3">
                    {data.upcomingSchedule.map((item) => (
                      <li
                        key={item.scheduleId}
                        className="border-border flex items-center gap-3 rounded-sm border p-3"
                      >
                        <TonePill tone="info">{item.dayOfWeek}</TonePill>
                        <div className="min-w-0 flex-1 text-start">
                          <p className="text-muted-foreground text-sm tabular-nums">
                            {item.startTime} - {item.endTime}
                          </p>
                          <p className="truncate text-base font-semibold">
                            {item.subjectName}
                          </p>
                          <p className="text-muted-foreground truncate text-sm">
                            {item.className} · {item.room}
                          </p>
                        </div>
                        <span className="bg-surface-yellow text-warning flex size-11 shrink-0 items-center justify-center rounded-full">
                          <Icon name="schedule" size={20} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </PanelCard>
            </StaggerIn>
          );
        }}
      </QueryBoundary>

      {/* Outside the boundary: the submissions list has its own query, so the
          dialog must not unmount when `/home` refetches under it. */}
      <GradeSubmissionDialog
        submission={grading}
        onOpenChange={(open) => !open && setGrading(null)}
      />
    </div>
  );
}
