import { Icon, type IconName } from "@/components/icons";
import { StaggerIn } from "@/components/motion/StaggerIn";
import { StatCard } from "@/components/data/StatCard";
import { PanelCard } from "@/components/data/PanelCard";
import { StatusBadge } from "@/components/data/StatusBadge";
import { DonutChart } from "@/components/charts/DonutChart";
import { TrendChart } from "@/components/charts/TrendChart";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { cn } from "@/lib/utils";
import { riskTone } from "@/portals/admin/status-tone";
import { TILE_TONE_SOLID } from "@/components/data/tones";
import { useAdminSummary } from "@/hooks/api/useAdmin";
import { displayDate, displayDay, statusLabel } from "@/lib/api-format";

type Tone = keyof typeof TILE_TONE_SOLID;

/** Chart palette, cycled by position - the API sends no colour per class. */
const SLICE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

/** Icon and tile tone per activity `type`, as the API spells it. */
const ACTIVITY_STYLE: Record<string, { icon: IconName; tone: Tone }> = {
  Student: { icon: "students", tone: "violet" },
  Teacher: { icon: "teachers", tone: "teal" },
  Lesson: { icon: "lessons", tone: "yellow" },
  Quiz: { icon: "quizzes", tone: "blue" },
  Assignment: { icon: "assignments", tone: "violet" },
  Announcement: { icon: "announcements", tone: "yellow" },
};

const FALLBACK_ACTIVITY = {
  icon: "notification" as IconName,
  tone: "blue" as Tone,
};

/* `riskTone` is shared rather than redeclared here, so one student cannot be
   badged differently on two screens. */

const ANNOUNCEMENT_TONE: Record<string, Tone> = {
  Academic: "violet",
  Administrative: "blue",
  Events: "teal",
  Important: "yellow",
};

export default function DashboardPage() {
  const query = useAdminSummary();

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="اجمالي الطلاب"
          value={query.data?.summary?.totalStudents ?? 0}
          unit="طالب/طالبة"
          icon="students"
          tone="violet"
          to="/admin/students"
        />
        {/* Was "اجمالي المعلمات" / "معلمة" - the feminine forms, counting a
            staff list that is not all women. Matched to the students card
            beside it and to the teachers screen, which already say
            "معلم/معلمة". */}
        <StatCard
          label="اجمالي المعلمين"
          value={query.data?.summary?.totalTeachers ?? 0}
          unit="معلم/معلمة"
          icon="teachers"
          tone="teal"
          to="/admin/teachers"
        />
        <StatCard
          label="اجمالي الدروس"
          value={query.data?.summary?.totalLessons ?? 0}
          unit="درس"
          icon="lessons"
          tone="yellow"
          to="/admin/lessons"
        />
        <StatCard
          label="اجمالي الكويزات"
          value={query.data?.summary?.totalQuizzes ?? 0}
          unit="كويز"
          icon="quizzes"
          tone="blue"
          to="/admin/quizzes"
        />
      </div>

      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <div className="grid gap-4 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[300px] rounded-lg" />
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-[260px] rounded-lg" />
              ))}
            </div>
          </div>
        }
      >
        {(data) => {
          const slices = (Array.isArray(data.studentDistribution) ? data.studentDistribution : [])
            // The seed data has twelve classes, most of them empty; an empty
            // class contributes nothing to the ring and only crowds the key.
            .filter((c) => c.studentsCount > 0)
            .map((c, i) => ({
              label: c.className,
              value: c.studentsCount,
              color: SLICE_COLORS[i % SLICE_COLORS.length],
            }));
          const totalStudents = slices.reduce((a, s) => a + s.value, 0);

          return (
            /* `contents` so the band adds the entrance without adding a box -
               the sections keep the parent column's own spacing. */
            <StaggerIn className="contents">
              <div className="grid items-stretch gap-4 xl:grid-cols-3">
                <PanelCard
                  title="النشاطات الأخيرة"
                  action={{ label: "عرض كل النشاطات", to: "/admin/reports" }}
                >
                  {(data.recentActivities?.length ?? 0) === 0 ? (
                    <EmptyState message="لا توجد نشاطات بعد" />
                  ) : (
                    <ul className="flex flex-col">
                      {(data.recentActivities ?? []).map((item, i) => {
                        const style =
                          ACTIVITY_STYLE[item.type] ?? FALLBACK_ACTIVITY;
                        return (
                          <li
                            key={item.id}
                            className={cn(
                              "flex items-center gap-3 py-3",
                              i > 0 && "border-border border-t",
                            )}
                          >
                            <span
                              className={cn(
                                "flex size-10 shrink-0 items-center justify-center rounded-sm",
                                TILE_TONE_SOLID[style.tone],
                              )}
                            >
                              <Icon name={style.icon} size={20} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {item.action}
                              </p>
                              <p className="text-muted-foreground truncate text-xs">
                                {item.description || item.message}
                              </p>
                            </div>
                            <span className="text-muted-foreground shrink-0 text-xs">
                              {displayDate(item.createdAtText)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </PanelCard>

                <PanelCard title="نسبة الحضور خلال الاسبوع">
                  <TrendChart
                    data={(data.weeklyAttendance ?? []).map((d) => ({
                      label: displayDay(d.day),
                      value: Math.round(d.attendancePercentage),
                    }))}
                    height={216}
                  />
                </PanelCard>

                <PanelCard
                  title="توزيع الطلاب حسب الصف"
                  action={{ label: "عرض كل الطلاب", to: "/admin/students" }}
                >
                  {slices.length === 0 ? (
                    <EmptyState message="لا يوجد طلاب مسجّلون بعد" />
                  ) : (
                    <DonutChart
                      slices={slices}
                      total={totalStudents}
                      totalLabel="اجمالي الطلاب"
                    />
                  )}
                </PanelCard>
              </div>

              <div className="grid items-stretch gap-4 xl:grid-cols-2">
                <PanelCard
                  title="الطلاب المعرضون للخطر"
                  action={{ label: "عرض الكل", to: "/admin/students" }}
                >
                  {(data.atRiskStudents?.length ?? 0) === 0 ? (
                    <EmptyState message="لا يوجد طلاب معرضون للخطر" />
                  ) : (
                    <ul className="flex flex-col">
                      {(data.atRiskStudents ?? []).map((student, i) => (
                        <li
                          key={student.studentId}
                          className={cn(
                            "flex items-center gap-3 py-3",
                            i > 0 && "border-border border-t",
                          )}
                        >
                          <Avatar className="size-11">
                            <AvatarFallback>
                              {(student.fullName ?? "").slice(0, 2)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">
                              {student.fullName}
                            </p>
                            <p className="text-muted-foreground truncate text-xs">
                              {student.className}
                            </p>
                          </div>
                          <StatusBadge tone={riskTone(student.riskStatus)}>
                            {statusLabel(student.riskStatus, student.riskText)}
                          </StatusBadge>
                        </li>
                      ))}
                    </ul>
                  )}
                </PanelCard>

                <PanelCard
                  title="الاعلانات"
                  action={{ label: "عرض الكل", to: "/admin/announcements" }}
                >
                  {(data.announcements?.length ?? 0) === 0 ? (
                    <EmptyState message="لا توجد إعلانات بعد" />
                  ) : (
                    <ul className="flex flex-col">
                      {(data.announcements ?? []).map((item, i) => {
                        const tone = ANNOUNCEMENT_TONE[item.category] ?? "blue";
                        return (
                          <li
                            key={item.announcementId}
                            className={cn(
                              "flex items-start gap-3 py-3",
                              i > 0 && "border-border border-t",
                            )}
                          >
                            <span
                              className={cn(
                                "flex size-10 shrink-0 items-center justify-center rounded-sm",
                                TILE_TONE_SOLID[tone],
                              )}
                            >
                              <Icon name="announcements" size={20} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {item.title}
                              </p>
                              <p className="text-muted-foreground truncate text-xs">
                                {item.content}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              <span
                                className={cn(
                                  "text-2xs rounded-xs px-2 py-0.5 font-medium",
                                  TILE_TONE_SOLID[tone],
                                )}
                              >
                                {item.categoryText}
                              </span>
                              <span className="text-muted-foreground text-2xs">
                                {displayDate(item.createdAtText)}
                              </span>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </PanelCard>
              </div>
            </StaggerIn>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
