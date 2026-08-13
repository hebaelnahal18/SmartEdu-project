import { useMemo } from "react";
import { Icon } from "@/components/icons";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { StatusBadge } from "@/components/data/StatusBadge";
import { ChildHeader } from "@/portals/parent/components/ChildHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatNumber } from "@/lib/format";
import { useSelectedChild } from "@/portals/parent/useSelectedChild";
import { useGuardianGrades } from "@/hooks/api/useGuardian";
import { countUnit, evaluationAr } from "@/lib/api-format";
import rankMedalSrc from "@/assets/parent/rank-medal.svg";

/**
 * Grades matrix.
 *
 * Built as a plain table rather than through DataTable: the header carries a
 * weight under each assessment name, there is no sorting or selection, and the
 * row set is a fixed list of subjects. Wiring it through the generic table
 * would add machinery this screen never uses.
 *
 * The API returns a *flat* list of grades, each tagged with an `examType`, so
 * the matrix is pivoted here: one row per subject, one column per assessment
 * type. A subject with no grade of a given type shows a dash rather than a
 * zero, because "not sat yet" and "scored nothing" are not the same thing.
 */
const WEIGHTED_COLUMNS = [
  { key: "Activity", label: "النشاط" },
  { key: "Monthly", label: "الشهري" },
  { key: "Midterm", label: "النصفي" },
  { key: "Final", label: "النهائي" },
] as const;

/**
 * What each assessment is worth, as a share of the marks on offer.
 *
 * These four figures were literals in the source - 20 / 10 / 20 / 50 - printed
 * under the column headings as fact. They are not the app's to assert: the
 * payload already says what each paper is marked out of (`maxScore`), and for
 * this account those totals are 20, 10, 20 and 50 out of 100, which is where
 * the literals came from. Deriving them means the header stays true for a
 * student on any other marking scheme instead of quietly misreporting it.
 *
 * A column the student has no mark in yet contributes nothing, so the shares
 * are taken over the papers actually sat - and nothing is shown at all until
 * there is enough to compute an honest figure.
 */
function columnWeights(
  rows: { cells: Record<string, { score: number; max: number }> }[],
): Record<string, string> {
  const maxByType: Record<string, number> = {};
  for (const col of WEIGHTED_COLUMNS) {
    // The same paper is marked out of the same total for every subject, so one
    // subject's denominator is the scheme's. `max` guards a stray outlier.
    const seen = rows
      .map((r) => r.cells[col.key]?.max)
      .filter((m): m is number => typeof m === "number" && m > 0);
    if (seen.length) maxByType[col.key] = Math.max(...seen);
  }

  const total = Object.values(maxByType).reduce((sum, m) => sum + m, 0);
  if (!total) return {};

  const out: Record<string, string> = {};
  for (const [key, max] of Object.entries(maxByType)) {
    out[key] = `${Math.round((max / total) * 100)}%`;
  }
  return out;
}

/**
 * Academic progress, derived from the subject's own percentage.
 *
 * `latestGrades` carries no status field, so this is read off the marks the
 * payload does send. The wording is the frame's - and the portal's own
 * elsewhere - rather than a second vocabulary invented for this table.
 */
function progressTone(pct: number) {
  if (pct >= 70) return { tone: "brand" as const, label: "مستقر" };
  if (pct >= 50) return { tone: "warning" as const, label: "يحتاج متابعة" };
  return { tone: "danger" as const, label: "معرض للخطر" };
}

/**
 * One of the two `2434:2205`/`2434:2208` cards: the heading and its badge at
 * the inline start, the figure beside them.
 */
function SummaryCard({
  title,
  badge,
  children,
}: {
  title: string;
  badge: string;
  children: React.ReactNode;
}) {
  return (
    /* The frame's 40 of inline padding and 46 of gap are desktop figures -
       they put the card at 312 inside a 240 phone column. Below `sm` the two
       halves stack instead, which keeps every element at the size the frame
       drew it rather than shrinking the ring and the type to fit. */
    <article className="bg-card flex items-center gap-8 rounded-xl px-10 py-6 shadow-[0_4px_10px_rgba(0,0,0,0.05)] max-sm:w-full max-sm:flex-col max-sm:items-start max-sm:gap-5 max-sm:px-5 xl:gap-[46px]">
      <div className="flex shrink-0 flex-col items-center gap-7">
        <h3 className="w-full text-start text-[20px] font-bold whitespace-nowrap text-black">
          {title}
        </h3>
        {badge ? (
          <span className="bg-brand-pink-50 text-brand-pink-700 flex h-[39px] min-w-[74px] items-center justify-center rounded-xl px-2 text-[16px] font-medium whitespace-nowrap">
            {badge}
          </span>
        ) : null}
      </div>
      {children}
    </article>
  );
}

export default function ParentGradesPage() {
  const { list, child, studentId, select, childrenError } = useSelectedChild();
  const query = useGuardianGrades(studentId);

  const rows = useMemo(() => {
    const grades = query.data?.latestGrades ?? [];
    const bySubject = new Map<
      number,
      {
        subject: string;
        /* The mark *and* its denominator: the columns are weighted differently
           and are marked out of different totals (10, 20, 50), so a bare "18"
           in one column and "45" in the next cannot be compared. */
        cells: Record<string, { score: number; max: number }>;
        earned: number;
        possible: number;
      }
    >();

    for (const g of grades) {
      const entry = bySubject.get(g.subjectId) ?? {
        subject: g.subjectName,
        cells: {},
        earned: 0,
        possible: 0,
      };
      if (g.examType) entry.cells[g.examType] = { score: g.score, max: g.maxScore };
      entry.earned += g.score;
      entry.possible += g.maxScore;
      bySubject.set(g.subjectId, entry);
    }

    return [...bySubject.values()].map((e) => ({
      ...e,
      total: e.possible ? Math.round((e.earned / e.possible) * 100) : 0,
    }));
  }, [query.data]);

  const weights = useMemo(() => columnWeights(rows), [rows]);

  return (
    <div className="flex flex-col gap-5">
      {/* No TermBar: `/grades` reports no `filters`, so there is no term or
          year to state. */}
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
            <div className="grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[180px] rounded-md" />
              ))}
            </div>
            <Skeleton className="h-64 rounded-md" />
          </div>
        }
      >
        {(data) => {
          /* Same reasoning as the dashboard: the body arriving does not
             guarantee `summary` came with it, and every figure below reads
             straight into it. */
          const summary = data.summary ?? {
            rank: null,
            totalStudentsInClass: 0,
            gradeLetter: "",
            evaluationText: "",
            overallAverage: 0,
            overallAverageText: "—",
          };
          return (
          <>
            {/* Frames `2434:2205`, `2434:2208`, `2434:2211`. Figma exports the
                row left-to-right, so its first card is the leftmost; here the
                order is reversed to put `المعدل العام` at the inline start.
                Each card is a row: the heading and its badge stacked at the
                start, the figure beside them. */}
            <div className="flex flex-wrap items-stretch gap-6 xl:gap-[45px]">
              <SummaryCard
                title="المعدل العام"
                badge={summary.overallAverageText}
              >
                {/* Unrounded: the frame reads `90.5%`, and rounding an average
                    to `91%` states a mark the student did not get. */}
                <ProgressRing
                  value={summary.overallAverage}
                  size={95}
                  thickness={10}
                  color="var(--se-pink-600)"
                  trackColor="var(--se-pink-100)"
                  label="المعدل العام"
                  valueClassName="text-brand-pink-700 text-[20px] font-medium"
                />
              </SummaryCard>

              <SummaryCard
                title="التقدير العام"
                badge={evaluationAr(summary.evaluationText)}
              >
                <span
                  className="bg-brand-pink-50 text-brand-pink flex size-[95px] shrink-0 items-center justify-center rounded-full text-[30px] font-semibold"
                  aria-hidden={!summary.gradeLetter}
                >
                  {summary.gradeLetter || "—"}
                </span>
              </SummaryCard>

              {/* The odd one out in the frame: no shadow, a tighter box, and
                  its heading over the figure rather than beside it. */}
              <article className="bg-card flex flex-col items-start gap-1 rounded-xl px-10 py-4 max-sm:w-full max-sm:px-5">
                <h3 className="text-[20px] font-bold text-black">
                  ترتيب الطالب على الصف
                </h3>
                <div className="flex items-center gap-[19px]">
                  <img
                    src={rankMedalSrc}
                    alt=""
                    className="size-[55px] shrink-0 select-none"
                  />
                  <div className="flex flex-col items-center gap-1 text-black">
                    <p className="text-[20px] font-medium tabular-nums">
                      {summary.rank === null ? "—" : formatNumber(summary.rank)}
                    </p>
                    {/* "من 4 طالب" - the noun has to agree with the count. */}
                    <p className="text-[16px] font-medium whitespace-nowrap">
                      {`من ${countUnit(summary.totalStudentsInClass, "student")}`}
                    </p>
                  </div>
                </div>
              </article>
            </div>

            <div className="flex flex-col gap-3">
              {/* Was a button with no handler. There is no report endpoint to
                  download, but printing the sheet is something the browser can
                  genuinely do, so it now does it rather than looking live and
                  answering nothing. */}
              {/* `2434:2024` sets this as a pink pill with its glyph at the
                  inline end. */}
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-brand-pink-50 text-brand-pink-700 focus-visible:ring-ring flex h-10 items-center gap-2 self-start rounded-lg px-4 text-[16px] font-medium outline-none focus-visible:ring-2"
              >
                طباعة كشف الدرجات
                <Icon name="download" size={18} />
              </button>

              {rows.length === 0 ? (
                <EmptyState message="لم تُرصد أي درجات بعد" />
              ) : (
                /* No outer rule in the frame: a tinted header band with
                   rounded top corners, then hairline row separators. */
                <div className="overflow-x-auto rounded-lg">
                  <Table>
                    <TableHeader className="bg-muted">
                      <TableRow className="border-0 hover:bg-transparent">
                        <TableHead className="text-foreground h-16 text-center text-[16px] font-semibold">
                          المواد
                        </TableHead>
                        {WEIGHTED_COLUMNS.map((col) => (
                          <TableHead
                            key={col.key}
                            className="text-foreground h-16 text-center text-[16px] font-semibold"
                          >
                            <span className="block">{col.label}</span>
                            {/* The weight is part of the column's meaning, so
                                it sits in the header rather than in a
                                footnote - and only when the marks on record
                                are enough to state it. */}
                            {weights[col.key] ? (
                              <span className="text-brand-pink block text-xs font-medium tabular-nums">
                                {weights[col.key]}
                              </span>
                            ) : null}
                          </TableHead>
                        ))}
                        <TableHead className="text-foreground h-16 text-center text-[16px] font-semibold">
                          المجموع العام
                        </TableHead>
                        <TableHead className="text-foreground h-16 text-center text-[16px] font-semibold">
                          التقدم الاكاديمي
                        </TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {rows.map((row) => {
                        const status = progressTone(row.total);
                        return (
                          <TableRow key={row.subject}>
                            <TableCell className="h-14 text-center text-[16px] font-medium whitespace-nowrap">
                              {row.subject}
                            </TableCell>
                            {WEIGHTED_COLUMNS.map((col) => {
                              const cell = row.cells[col.key];
                              return (
                                <TableCell
                                  key={col.key}
                                  className="text-center text-[16px] tabular-nums"
                                  /* The mark alone, as the frame prints it -
                                     what each paper is out of is stated once
                                     in the header rather than repeated on
                                     every cell. Kept on the title so the
                                     denominator is still recoverable. */
                                  title={
                                    cell
                                      ? `${formatNumber(cell.score)} / ${formatNumber(cell.max)}`
                                      : undefined
                                  }
                                >
                                  {cell ? formatNumber(cell.score) : "—"}
                                </TableCell>
                              );
                            })}
                            {/* The sum of the papers, not the percentage: the
                                column is headed "المجموع العام". For this
                                marking scheme the two coincide - the four
                                denominators total 100 - but the sum stays true
                                on a scheme where they do not. */}
                            <TableCell className="text-center text-[16px] font-bold tabular-nums">
                              {formatNumber(row.earned)}
                            </TableCell>
                            <TableCell className="text-center">
                              <StatusBadge
                                tone={status.tone}
                                className="justify-center"
                              >
                                {status.label}
                              </StatusBadge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
