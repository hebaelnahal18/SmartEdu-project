import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { PanelCard } from "@/components/data/PanelCard";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { ChildHeader } from "@/portals/parent/components/ChildHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSelectedChild } from "@/portals/parent/useSelectedChild";
import { useGuardianExams } from "@/hooks/api/useGuardian";
import { countUnit, displayDate, examTypeAr, sessionModeAr, timeAr } from "@/lib/api-format";

/**
 * Tabs filter on the API's own `examType`, so no translation table is needed
 * and a type the API adds later still shows under "الكل".
 */
const TABS = [
  { value: "all", label: "الكل" },
  { value: "Monthly", label: "الاختبارات الشهرية" },
  { value: "Midterm", label: "الاختبارات النصفية" },
  { value: "Final", label: "الاختبارات النهائية" },
  { value: "Quiz", label: "الكويزات" },
] as const;

/**
 * `/exams` puts the delivery mode in its `status` field - "Onsite" or
 * "SmartEdu" - never a sit/graded/missed state. The tones key on those modes
 * and the column header names what it actually holds.
 */
const MODE_PILL: Record<string, PillTone> = {
  onsite: "warning",
  "smart edu": "info",
  smartedu: "info",
};

export default function ParentTestsPage() {
  const { list, child, studentId, select, childrenError } = useSelectedChild();
  const query = useGuardianExams(studentId);
  const [tab, setTab] = useState("all");

  const rows = useMemo(() => {
    const exams = query.data?.exams ?? [];
    return tab === "all" ? exams : exams.filter((e) => e.examType === tab);
  }, [query.data, tab]);

  return (
    <div className="flex flex-col gap-5">
      {/* No TermBar: `/exams` carries no `filters`. */}
      <ChildHeader
        child={child}
        children={list}
        onChange={select}
        variant="compact"
      />

      <QueryBoundary
        query={query}
          blockedBy={childrenError}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-56 rounded-lg" />
            <Skeleton className="h-64 rounded-lg" />
          </div>
        }
      >
        {(data) => {
          const schedule = data.finalSchedule ?? [];
          const ordered = [...schedule].sort((a, b) =>
            (a.date ?? "").localeCompare(b.date ?? ""),
          );
          const span = {
            first: ordered[0]?.dateText,
            last: ordered[ordered.length - 1]?.dateText,
          };
          return (
            <>
              <PanelCard title="جدول الاختبارات النهائية">
                {schedule.length === 0 ? (
                  <EmptyState message="لم يُنشر جدول الاختبارات النهائية بعد" />
                ) : (
                  <>
                    {/* First and last by date, not by array position: the API
                        does not promise `finalSchedule` is ordered, so reading
                        `[0]` and `[length-1]` could report a start after its
                        own end. The blanket "المدة" that sat here came from
                        `[0]` too and was stated as if it applied to every
                        paper; each row carries its own below. */}
                    <div className="text-muted-foreground mb-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                      <span className="flex items-center gap-1.5">
                        <Icon name="schedule" size={16} />
                        {`تبدأ ${displayDate(span.first)}`}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Icon name="schedule" size={16} />
                        {`تنتهي ${displayDate(span.last)}`}
                      </span>
                    </div>

                    {/* Transposed on purpose: the design lists metrics down the
                        side and subjects across, so a parent scans one row per
                        question asked. */}
                    <Table containerClassName="rounded-sm border border-border">
                      <TableBody>
                        <TableRow className="bg-muted hover:bg-muted">
                          <TableCell className="text-foreground font-semibold whitespace-nowrap">
                            الاختبارات النهائية
                          </TableCell>
                          {/* Keyed on the subject, not `examId`: the entries in
                              `finalSchedule` carry no exam id, so every key
                              here was `undefined` and React warned on each
                              render. The column IS the subject. */}
                          {ordered.map((e, i) => (
                            <TableCell
                              key={`${e.subjectId}-${i}`}
                              className="text-foreground font-semibold whitespace-nowrap"
                            >
                              {e.subjectName}
                            </TableCell>
                          ))}
                        </TableRow>
                        {(
                          [
                            [
                              "التاريخ",
                              ordered.map((e) => displayDate(e.dateText)),
                              "schedule",
                            ],
                            ["الوقت", ordered.map((e) => timeAr(e.date)), "clock"],
                            [
                              "المدة",
                              ordered.map(
                                (e) =>
                                  countUnit(e.durationMinutes, "minute"),
                              ),
                              "clock",
                            ],
                          ] as const
                        ).map(([label, values, icon]) => (
                          <TableRow key={label}>
                            <TableCell className="whitespace-nowrap">
                              <span className="flex items-center gap-2 font-medium">
                                <Icon
                                  name={icon}
                                  size={16}
                                  className="text-muted-foreground"
                                />
                                {label}
                              </span>
                            </TableCell>
                            {values.map((v, i) => (
                              <TableCell
                                key={i}
                                className="text-muted-foreground whitespace-nowrap"
                              >
                                {v}
                              </TableCell>
                            ))}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                )}
              </PanelCard>

              <PanelCard title="سجل الاختبارات" bodyClassName="px-0 pb-0">
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4">
                  <Tabs value={tab} onValueChange={setTab}>
                    <TabsList>
                      {TABS.map((tab) => (
                        <TabsTrigger key={tab.value} value={tab.value}>
                          {tab.label}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      {[
                        "المادة",
                        "تاريخ الاختبار",
                        "الساعة",
                        "المدة",
                        "نوع الاختبار",
                        "نمط الاختبار",
                        "الدرجة النهائية",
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
                    {rows.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell
                          colSpan={7}
                          className="text-muted-foreground h-32 text-center"
                        >
                          لا توجد اختبارات في هذه الفئة
                        </TableCell>
                      </TableRow>
                    ) : (
                      rows.map((row) => (
                        <TableRow key={`${row.source}-${row.examId}`}>
                          <TableCell className="font-medium whitespace-nowrap">
                            {row.subjectName}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {displayDate(row.dateText)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {timeAr(row.examDate)}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {countUnit(row.durationMinutes, "minute")}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {examTypeAr(row.examTypeText, row.examType)}
                          </TableCell>
                          <TableCell>
                            <TonePill
                              tone={
                                MODE_PILL[
                                  (row.status ?? "").trim().toLowerCase()
                                ] ?? "neutral"
                              }
                            >
                              {sessionModeAr(row.statusText || row.status)}
                            </TonePill>
                          </TableCell>
                          <TableCell className="font-semibold tabular-nums">
                            {row.scoreText}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </PanelCard>
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
