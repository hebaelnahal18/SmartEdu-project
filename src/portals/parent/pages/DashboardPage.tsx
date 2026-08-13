import { Icon } from "@/components/icons";
import { StaggerIn } from "@/components/motion/StaggerIn";
import { BarChart } from "@/components/charts/BarChart";
import { PanelCard } from "@/components/data/PanelCard";
import { ChildHeader } from "@/portals/parent/components/ChildHeader";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { TILE_TONE_SOLID } from "@/components/data/tones";
import { useSelectedChild } from "@/portals/parent/useSelectedChild";
import {
  hasAtRiskSubject,
  progressColor,
  progressLegend,
} from "@/portals/parent/academic-progress";
import { useGuardianDashboard } from "@/hooks/api/useGuardian";
import { displayDate, timeAr, countUnit } from "@/lib/api-format";

export default function ParentDashboardPage() {
  const { list, child, studentId, select, childrenError } = useSelectedChild();
  const query = useGuardianDashboard(studentId);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-xl font-semibold">
          {/* `guardian` is a nested section like any other and is not
              guaranteed to be present just because the body is. */}
          {query.data?.guardian?.guardianName
            ? `مرحبًا ${query.data.guardian.guardianName} !`
            : "مرحبًا !"}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">
          اليك ملخص ما يخص طفلك
        </p>
      </div>

      <ChildHeader child={child} children={list} onChange={select} />

      <QueryBoundary
        query={query}
          blockedBy={childrenError}
        fallback={
          <div className="flex flex-col gap-5">
            <div className="grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[132px] rounded-[12px]" />
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              <Skeleton className="h-[360px] rounded-lg" />
              <Skeleton className="h-[360px] rounded-lg" />
            </div>
          </div>
        }
      >
        {(data) => {
          /* `QueryBoundary` guarantees a body, not the shape of one. Swagger
             declares these responses as a bare `200 OK`, so a missing section
             or a null array is not ruled out by anything. Defaults here mean a
             partial payload renders the parts that did arrive rather than
             taking the whole screen to the error boundary over one field. */
          const summary = data.summary ?? {
            attendanceText: "—",
            averageGradeText: "—",
            assignmentsCount: 0,
          };
          const progress = Array.isArray(data.academicProgress)
            ? data.academicProgress
            : [];
          const upcoming = Array.isArray(data.upcomingAssignments)
            ? data.upcomingAssignments
            : [];
          const schedule = Array.isArray(data.finalExamSchedule)
            ? data.finalExamSchedule
            : [];

          return (
          /* `contents` so the band adds the entrance without adding a box. */
          <StaggerIn className="contents">
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Each note states what its figure is actually measured over:
                  `/dashboard` reports no date window (`filters` is null on both
                  fields), carries no class average to compare against, and
                  `assignmentsCount` is a total rather than a remainder. */}
              <MetricCard
                label="الحضور"
                value={summary.attendanceText}
                note="من الحصص المسجّلة"
                icon="attendance"
              />
              <MetricCard
                label="المعدل العام"
                value={summary.averageGradeText}
                note="في جميع المواد"
                icon="grades"
              />
              <MetricCard
                label="الواجبات"
                value={formatNumber(summary.assignmentsCount)}
                note="المرصودة حتى الآن"
                icon="assignments"
              />
            </div>

            <div className="grid items-stretch gap-4 xl:grid-cols-2">
              <PanelCard title="التقدم الأكاديمي">
                {/* One entry per status actually present, labelled with the
                    API's own `statusText` - see `progressLegend`. */}
                <div className="mb-2 flex flex-wrap items-center gap-4 text-sm">
                  {progressLegend(progress).map((entry) => (
                    <LegendDot
                      key={entry.label}
                      color={entry.color}
                      label={entry.label}
                    />
                  ))}
                </div>

                {progress.length ? (
                  <BarChart
                    data={progress.map((s) => ({
                      label: s.subjectName,
                      value: Math.round(s.percentage),
                      // Colour comes from the status alone - never the subject,
                      // its id, its index or its percentage.
                      color: progressColor(s.status),
                    }))}
                    height={260}
                  />
                ) : (
                  <EmptyState message="لا توجد بيانات تقدم بعد" />
                )}

                {/* The frame's advisory line. Shown only when the API actually
                    reports a subject needing attention, rather than as fixed
                    copy about a named student. */}
                {hasAtRiskSubject(progress) ? (
                  <p className="text-muted-foreground mt-3 flex items-start gap-2 text-sm">
                    <Icon
                      name="danger"
                      size={18}
                      className="text-warning shrink-0"
                    />
                    تم رصد انخفاض في مستوى الأداء في بعض المواد مقارنة بباقي المواد.
                  </p>
                ) : null}
              </PanelCard>

              <PanelCard
                title="الواجبات القادمة"
                action={{ label: "عرض الكل", to: "/parent/homework" }}
              >
                {upcoming.length ? (
                  <ul className="flex flex-col gap-3">
                    {upcoming.map((item) => (
                      <li
                        key={item.assignmentId}
                        className="border-border flex items-center gap-3 rounded-sm border p-3"
                      >
                        <span
                          className={cn(
                            "flex size-11 shrink-0 items-center justify-center rounded-full",
                            TILE_TONE_SOLID.violet,
                          )}
                        >
                          <Icon name="assignments" size={20} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-base font-semibold">
                            {item.title}
                          </p>
                          <p className="text-muted-foreground truncate text-sm">
                            {item.subjectName}
                          </p>
                        </div>
                        <div className="shrink-0 text-start">
                          <p className="text-muted-foreground text-xs">
                            {timeAr(item.dueDate)}
                          </p>
                          <p className="text-primary text-sm font-semibold">
                            {displayDate(item.dueDateText)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState message="لا توجد واجبات قادمة" />
                )}
              </PanelCard>
            </div>

            <PanelCard
              title="جدول الاختبارات النهائية"
              action={{ label: "عرض الكل", to: "/parent/tests" }}
            >
              {schedule.length ? (
                /* Transposed on purpose: the design lists metrics down the
                   side and subjects across, so a parent scans one row per
                   question asked. */
                <Table containerClassName="rounded-sm border border-border">
                  <TableBody>
                    <TableRow className="bg-muted hover:bg-muted">
                      <TableCell className="text-foreground font-semibold whitespace-nowrap">
                        الاختبارات النهائية
                      </TableCell>
                      {/* Keyed on the subject and its position, not `examId`:
                          the timetable rows carry no exam id, so every key here
                          was `undefined` and React logged a duplicate-key
                          error on each render. The column IS the subject. */}
                      {schedule.map((e, i) => (
                        <TableCell
                          key={`${e.subjectId}-${i}`}
                          className="text-foreground font-semibold whitespace-nowrap"
                        >
                          {e.subjectName}
                        </TableCell>
                      ))}
                    </TableRow>
                    <ScheduleRow
                      icon="schedule"
                      label="التاريخ"
                      values={schedule.map((e) =>
                        displayDate(e.dateText),
                      )}
                    />
                    <ScheduleRow
                      icon="clock"
                      label="الوقت"
                      values={schedule.map((e) => timeAr(e.date))}
                    />
                    <ScheduleRow
                      icon="clock"
                      label="المدة"
                      values={schedule.map(
                        (e) => countUnit(e.durationMinutes, "minute"),
                      )}
                    />
                  </TableBody>
                </Table>
              ) : (
                <EmptyState message="لم يُنشر جدول الاختبارات النهائية بعد" />
              )}
            </PanelCard>
          </StaggerIn>
          );
        }}
      </QueryBoundary>
    </div>
  );
}

function ScheduleRow({
  icon,
  label,
  values,
}: {
  icon: "schedule" | "clock";
  label: string;
  values: string[];
}) {
  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        <span className="flex items-center gap-2 font-medium">
          <Icon name={icon} size={16} className="text-muted-foreground" />
          {label}
        </span>
      </TableCell>
      {values.map((v, i) => (
        <TableCell key={i} className="text-muted-foreground whitespace-nowrap">
          {v}
        </TableCell>
      ))}
    </TableRow>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="size-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

/**
 * `1983:799` and its two siblings.
 *
 * Each card carries one accent that colours both the figure and the disc behind
 * its mark, and the three are unrelated to each other - amber, lavender, green.
 * The card itself is white on a 12 radius with a soft drop shadow and no border.
 */
const METRIC_ACCENT = {
  attendance: "#75ca90",
  grades: "#b795fc",
  assignments: "#ffbf38",
} as const;

function MetricCard({
  label,
  value,
  note,
  icon,
}: {
  label: string;
  value: string;
  note: string;
  icon: keyof typeof METRIC_ACCENT;
}) {
  const accent = METRIC_ACCENT[icon];

  return (
    <article
      className="bg-card flex items-center justify-between gap-4 rounded-[12px] px-8 py-2"
      style={{ filter: "drop-shadow(0 4px 5px rgba(0,0,0,0.05))" }}
    >
      <div className="min-w-0">
        {/* 20 / 24 / 16, with the figure taking the card's own accent and the
            note in the file's `#aaa` rather than the muted token. */}
        {/* Pinned: the project remaps `--text-xl` to 24 and `--text-2xl` to 32,
            so the named steps would overshoot the frame's 20 and 24. */}
        <p className="text-[20px] font-semibold text-black">{label}</p>
        <p
          className="mt-2 text-[24px] font-bold tabular-nums"
          style={{ color: accent }}
        >
          {value}
        </p>
        <p className="mt-0.5 text-base text-[#aaa]">{note}</p>
      </div>
      <span
        className="flex shrink-0 items-center justify-center rounded-[32px] p-[18px] text-white"
        style={{ backgroundColor: accent }}
      >
        <Icon name={icon} size={32} />
      </span>
    </article>
  );
}
