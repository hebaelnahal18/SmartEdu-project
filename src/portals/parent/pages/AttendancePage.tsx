import { Fragment, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { PanelCard } from "@/components/data/PanelCard";
import { TonePill } from "@/components/data/TonePill";
import { ChildHeader } from "@/portals/parent/components/ChildHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { useSelectedChild } from "@/portals/parent/useSelectedChild";
import { useGuardianAttendance } from "@/hooks/api/useGuardian";
import { AttendanceDetailDrawer } from "@/portals/parent/components/AttendanceDetailDrawer";
import {
  countUnit,
  displayDate,
  isLate,
  isOnsiteSession,
  isPresent,
  sessionModeAr,
  statusLabel,
}  from "@/lib/api-format";
import type { GuardianAttendance } from "@/api/types/guardian";

/**
 * One figure from the attendance summary (frames `1495:156`, `1495:157`,
 * `1495:159`, `2031:743`).
 *
 * The four cards are one shape with four treatments: a white 12-radius card on
 * a soft drop shadow - no border - with the label, figure and caption at the
 * inline-start edge and the glyph closing the row at the other.
 *
 * The glyph sits at the higher x in the frame, and that was first read as "the
 * right, which is the start in RTL" - so it was written first and rendered
 * leading. But these frames are exported left-to-right like the rest of the
 * file, where a higher x is the *end* of the row; mirrored into an RTL page
 * that is the left. Taken literally it put the glyph at the start and pushed
 * the text to the far edge, against both the frame and every other stat card
 * in the portal.
 */
interface StatCardProps {
  label: string;
  value: number;
  note: string;
  /** The figure's ink; each card has its own. */
  valueClassName: string;
  icon: IconName;
  iconSize?: number;
  /** Omitted on the absence card, which carries a bare glyph. */
  chipClassName?: string;
}

function StatCard({
  label,
  value,
  note,
  valueClassName,
  icon,
  iconSize = 28,
  chipClassName,
  pending,
}: StatCardProps & { pending: boolean }) {
  return (
    <article className="bg-card flex items-center justify-between gap-4 rounded-md p-5 shadow-[0_4px_10px_rgba(0,0,0,0.05)]">
      <div className="min-w-0 text-start">
        <p className="text-[16px] font-bold text-black">{label}</p>
        <p
          className={cn(
            "mt-2 text-[28px] leading-normal font-bold tabular-nums",
            valueClassName,
          )}
        >
          {pending ? "—" : formatNumber(value)}
        </p>
        <p className="text-muted-foreground mt-2 text-[14px]">{note}</p>
      </div>

      {chipClassName ? (
        <span
          className={cn(
            "flex size-14 shrink-0 items-center justify-center rounded-full",
            chipClassName,
          )}
        >
          <Icon name={icon} size={iconSize} />
        </span>
      ) : (
        <Icon
          name={icon}
          size={iconSize}
          className={cn("shrink-0", valueClassName)}
        />
      )}
    </article>
  );
}

export default function ParentAttendancePage() {
  const { list, child, studentId, select, childrenError } = useSelectedChild();
  const query = useGuardianAttendance(studentId);

  const [status, setStatus] = useState("all");
  const [subject, setSubject] = useState("all");
  /** The session whose drawer is open, or null. */
  const [openRecord, setOpenRecord] = useState<
    GuardianAttendance["records"][number] | null
  >(null);

  const records = useMemo(() => query.data?.records ?? [], [query.data]);

  /* Filter options come from the records themselves, so the menus can never
     offer a status or a subject that is not actually in the log. */
  const statuses = useMemo(
    () => [...new Map(records.map((r) => [r.status, r.statusText])).entries()],
    [records],
  );
  const subjects = useMemo(
    () => [...new Set(records.map((r) => r.subjectName))],
    [records],
  );

  const filtered = useMemo(
    () =>
      records.filter(
        (r) =>
          (status === "all" || r.status === status) &&
          (subject === "all" || r.subjectName === subject),
      ),
    [records, status, subject],
  );

  /* Sessions are grouped under a date row rather than repeating the date in
     every row, which is how the file reads and keeps the day's session count
     attached to the day it belongs to. The API returns a flat log, so the
     grouping happens here. */
  const days = useMemo(() => {
    const byDay = new Map<
      string,
      { label: string; sessions: GuardianAttendance["records"] }
    >();
    for (const record of filtered) {
      /* A record with no date still belongs somewhere: grouping on a bare
         `record.date.slice` threw on a null and took the screen down, and
         dropping the row instead would silently lose a session from the log. */
      const key = (record.date ?? "").slice(0, 10) || "unknown";
      const entry = byDay.get(key);
      if (entry) entry.sessions.push(record);
      else
        byDay.set(key, {
          label: displayDate(record.dateText),
          sessions: [record],
        });
    }
    return [...byDay.entries()]
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([key, v]) => ({ key, ...v }));
  }, [filtered]);

  const summary = query.data?.summary;

  /* The frame's "من أصل 26" is the total number of school days, which the
     summary does not report - it reports the two halves. Attended plus absent
     is the whole, so the figure is summed here rather than being a constant on
     the card. */
  const attendanceDays = summary?.attendanceDays ?? 0;
  const absences = summary?.absences ?? 0;
  const schoolDays = attendanceDays + absences;

  const stats: StatCardProps[] = [
    {
      label: "عدد أيام الحضور",
      value: attendanceDays,
      note: `من أصل ${formatNumber(schoolDays)}`,
      valueClassName: "text-success",
      icon: "calendarTick",
      /* The only one of the four the frame fills: a solid disc with the glyph
         knocked out white, where the other two are a tint of their own ink. */
      chipClassName: "bg-success text-success-foreground",
    },
    {
      label: "حصص smart edu",
      value: summary?.smartEduSessions ?? 0,
      note: "هذا الشهر",
      valueClassName: "text-brand-blue",
      icon: "monitor",
      chipClassName: "bg-surface-blue text-brand-blue",
    },
    {
      label: "حصص الوجاهي",
      value: summary?.onsiteSessions ?? 0,
      note: "هذا الشهر",
      valueClassName: "text-brand-orange",
      icon: "teachers",
      chipClassName: "bg-brand-orange/15 text-brand-orange",
    },
    {
      label: "الغياب",
      value: absences,
      note: "هذا الشهر",
      valueClassName: "text-destructive",
      /* Deliberately no chip: this card carries the bare ringed cross rather
         than a tinted disc, and at 44 rather than inside a 56. */
      icon: "close",
      iconSize: 44,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* No TermBar: `/attendance` carries no `filters`, so there is no term
          or year to state. */}
      <ChildHeader
        child={child}
        children={list}
        onChange={select}
        variant="compact"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} pending={query.isPending} />
        ))}
      </div>

      <PanelCard title="سجل الحضور" bodyClassName="px-0 pb-0">
        <div className="flex flex-wrap gap-3 px-5 pb-4">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-36" aria-label="الحالة">
              <SelectValue placeholder="كل الحالات" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              {statuses.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger className="w-36" aria-label="المادة">
              <SelectValue placeholder="كل المواد" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل المواد</SelectItem>
              {subjects.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <QueryBoundary
          query={query}
          blockedBy={childrenError}
          fallback={<Skeleton className="mx-5 mb-5 h-64 rounded-sm" />}
        >
          {() =>
            days.length === 0 ? (
              <EmptyState message="لا توجد سجلات حضور" className="pb-8" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    {[
                      "الوقت",
                      "المادة",
                      "المعلم",
                      "نمط الحصة",
                      "الحالة",
                      /* The frame's own last column: a disclosure that opens
                         the session's detail drawer. It replaces the note
                         column that stood here - the note itself moved into
                         the drawer, which is the only thing that used to be
                         behind this chevron and now has a panel to open. */
                      "التفاصيل",
                    ].map((h) => (
                      <TableHead
                        key={h}
                        className="text-foreground text-start text-sm font-semibold"
                      >
                        {h}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {days.map((day) => (
                    <Fragment key={day.key}>
                      <TableRow className="bg-brand-pink-50 hover:bg-brand-pink-50">
                        <TableCell colSpan={5} className="h-11">
                          <span className="flex items-center gap-2 font-semibold">
                            <Icon
                              name="schedule"
                              size={16}
                              className="text-brand-pink"
                            />
                            {day.label}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground h-11 text-xs">
                          {/* "1 حصص" is not Arabic. The count agrees with the
                              number, the way every other figure here does. */}
                          {countUnit(day.sessions.length, "session")}
                        </TableCell>
                      </TableRow>

                      {day.sessions.map((s) => {
                        /* Not `s.status === "Present"`: the API answers in
                           Arabic here, so that comparison was false for every
                           record and a child who attended was shown in red
                           under a ✗ - the opposite of what the row said. */
                        const attended = isPresent(s.status);
                        const late = isLate(s.status);
                        return (
                          <TableRow key={s.attendanceRecordId}>
                            <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                              {/* Latin clock range ("8:00 - 8:45 AM"): without
                                  dir=ltr the meridiem and the range dash
                                  reorder in RTL. The attribute goes on the text
                                  run, not the cell - putting it on the cell
                                  flips the column's alignment away from its
                                  neighbours. */}
                              <span dir="ltr">{s.time}</span>
                            </TableCell>
                            <TableCell className="font-medium whitespace-nowrap">
                              {s.subjectName}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                              {s.teacherName}
                            </TableCell>
                            <TableCell>
                              <TonePill
                                tone={
                                  isOnsiteSession(s.sessionType)
                                    ? "warning"
                                    : "info"
                                }
                              >
                                {sessionModeAr(s.sessionType)}
                              </TonePill>
                            </TableCell>
                            <TableCell>
                              <span
                                className={cn(
                                  "flex items-center gap-1.5 text-sm font-medium",
                                  late
                                    ? "text-warning"
                                    : attended
                                      ? "text-success"
                                      : "text-destructive",
                                )}
                              >
                                <Icon
                                  name={
                                    late
                                      ? "clock"
                                      : attended
                                        ? "success"
                                        : "close"
                                  }
                                  size={16}
                                />
                                {statusLabel(s.status, s.statusText)}
                              </span>
                            </TableCell>
                            <TableCell>
                              <button
                                type="button"
                                onClick={() => setOpenRecord(s)}
                                aria-label={`عرض تفاصيل ${s.subjectName} - ${displayDate(s.dateText)}`}
                                className="text-muted-foreground hover:text-foreground hover:bg-muted focus-visible:ring-ring flex size-8 items-center justify-center rounded-xs transition-colors outline-none focus-visible:ring-2"
                              >
                                <Icon name="chevronEnd" size={18} />
                              </button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </Fragment>
                  ))}
                </TableBody>
              </Table>
            )
          }
        </QueryBoundary>
      </PanelCard>

      {/* Outside the boundary, so a refetch of the log underneath cannot
          unmount the drawer the parent is reading. */}
      <AttendanceDetailDrawer
        record={openRecord}
        student={query.data?.student}
        onClose={() => setOpenRecord(null)}
      />
    </div>
  );
}
