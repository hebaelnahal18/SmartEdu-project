import { useMemo } from "react";
import { TonePill, type PillTone } from "@/components/data/TonePill";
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
import {
  useTeacherClasses,
  useTeacherStudentAttendance,
  useTeacherStudentGrades,
  useTeacherStudentSubmissions,
} from "@/hooks/api/useTeacher";
import { formatNumber } from "@/lib/format";
import {
  dateAr,
  examTypeAr,
  isLate,
  isPresent,
  sessionModeAr,
  statusLabel,
} from "@/lib/api-format";

const num = (n: number) => formatNumber(n, "arabic");

export type RecordTab = "grades" | "attendance" | "assignments";

/** Every panel is the same table with different columns. */
function Panel({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <Table containerClassName="rounded-md border border-border">
      <TableHeader className="bg-muted">
        <TableRow className="hover:bg-transparent">
          {headers.map((h) => (
            <TableHead
              key={h}
              className="text-foreground text-start text-sm font-semibold"
            >
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
  );
}

const SKELETON = <Skeleton className="h-48 rounded-md" />;

/**
 * The rows behind the three tabs on a student's page.
 *
 * `/students/{id}/details` answers with headline figures and no records, so
 * each tab reads the shared controller that carries them: `/api/Grades`,
 * `/api/Attendance` and `/api/StudentSubmissions`, all keyed by student.
 *
 * Only the open tab requests anything. The three are siblings on one screen and
 * fetching all of them on mount would be three requests to show one table.
 *
 * These are not teacher-scoped routes, so they report a bare `subjectId` where
 * the dashboard payloads report a name. The teacher's own subject list resolves
 * it; a subject they do not teach falls back to its id rather than rendering
 * blank.
 */
export function StudentRecordPanel({
  studentId,
  tab,
}: {
  studentId: number | undefined;
  tab: RecordTab;
}) {
  const classes = useTeacherClasses();
  const grades = useTeacherStudentGrades(studentId, tab === "grades");
  const attendance = useTeacherStudentAttendance(
    studentId,
    tab === "attendance",
  );
  const submissions = useTeacherStudentSubmissions(
    studentId,
    tab === "assignments",
  );

  const subjectName = useMemo(() => {
    const byId = new Map<number, string>();
    for (const subject of classes.data?.subjects ?? []) {
      byId.set(subject.subjectId, subject.subjectName);
    }
    return (id: number | null | undefined) =>
      (typeof id === "number" ? byId.get(id) : undefined) ??
      (typeof id === "number" ? `#${num(id)}` : "—");
  }, [classes.data]);

  if (tab === "grades") {
    return (
      <QueryBoundary
        query={grades}
        fallback={SKELETON}
        isEmpty={(rows) => rows.length === 0}
        empty={<EmptyState message="لا توجد درجات مسجلة لهذا الطالب" />}
      >
        {(rows) => (
          <Panel headers={["المادة", "النوع", "الدرجة", "التاريخ", "ملاحظات"]}>
            {rows.map((row, index) => {
              const score = row.score ?? 0;
              const max = row.maxScore ?? 0;
              /* Colour on the fraction, not the raw score: a 7 is a pass out of
                 10 and a fail out of 20. */
              const ratio = max > 0 ? score / max : null;
              const tone: PillTone =
                ratio === null
                  ? "neutral"
                  : ratio >= 0.8
                    ? "success"
                    : ratio >= 0.5
                      ? "warning"
                      : "danger";
              return (
                <TableRow key={row.id ?? index}>
                  <TableCell className="font-medium">
                    {subjectName(row.subjectId)}
                  </TableCell>
                  <TableCell>{examTypeAr(row.gradeType)}</TableCell>
                  <TableCell>
                    <TonePill tone={tone}>
                      {`${num(score)}/${num(max)}`}
                    </TonePill>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {dateAr(row.examDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.notes || "—"}
                  </TableCell>
                </TableRow>
              );
            })}
          </Panel>
        )}
      </QueryBoundary>
    );
  }

  if (tab === "attendance") {
    return (
      <QueryBoundary
        query={attendance}
        fallback={SKELETON}
        isEmpty={(rows) => rows.length === 0}
        empty={<EmptyState message="لا توجد سجلات حضور لهذا الطالب" />}
      >
        {(rows) => (
          <Panel headers={["التاريخ", "المادة", "الحالة", "نوع الحصة", "ملاحظات"]}>
            {rows.map((row, index) => (
              <TableRow key={row.id ?? index}>
                <TableCell className="whitespace-nowrap">
                  {dateAr(row.attendanceDate)}
                </TableCell>
                <TableCell>{subjectName(row.subjectId)}</TableCell>
                <TableCell>
                  {/* Late counts as attended but is worth colouring apart from
                      a clean present - same reading the guardian screens use. */}
                  <TonePill
                    tone={
                      isLate(row.status)
                        ? "warning"
                        : isPresent(row.status)
                          ? "success"
                          : "danger"
                    }
                  >
                    {statusLabel(row.status)}
                  </TonePill>
                </TableCell>
                <TableCell>{sessionModeAr(row.sessionType)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {row.notes || "—"}
                </TableCell>
              </TableRow>
            ))}
          </Panel>
        )}
      </QueryBoundary>
    );
  }

  return (
    <QueryBoundary
      query={submissions}
      fallback={SKELETON}
      isEmpty={(rows) => assignmentsOnly(rows).length === 0}
      empty={<EmptyState message="لا توجد تسليمات واجبات لهذا الطالب" />}
    >
      {(all) => (
        <Panel headers={["الواجب", "الحالة", "الدرجة", "تاريخ التسليم"]}>
          {assignmentsOnly(all).map((row, index) => (
            <TableRow key={row.id ?? index}>
              <TableCell className="font-medium">{row.title || "—"}</TableCell>
              <TableCell>
                <TonePill tone={SUBMISSION_TONE[row.status ?? ""] ?? "neutral"}>
                  {statusLabel(row.status)}
                </TonePill>
              </TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">
                {/* Ungraded submissions carry a null score, which is not a
                    zero - a zero is a mark the teacher gave. */}
                {typeof row.score === "number"
                  ? `${num(row.score)}/${num(row.totalMarks ?? 0)}`
                  : "—"}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {dateAr(row.submittedAt)}
              </TableCell>
            </TableRow>
          ))}
        </Panel>
      )}
    </QueryBoundary>
  );
}

const SUBMISSION_TONE: Record<string, PillTone> = {
  Graded: "success",
  Completed: "success",
  Submitted: "warning",
  Pending: "warning",
  Late: "danger",
};

/**
 * `/StudentSubmissions/student/{id}` returns quiz submissions alongside
 * assignment ones; this tab is the assignments one. The type string is checked
 * as well as the id because the API is not consistent about filling
 * `assignmentId` in on rows whose `submissionType` already says Assignment.
 */
function assignmentsOnly<T extends { assignmentId?: number | null; submissionType?: string | null }>(
  rows: T[],
): T[] {
  return rows.filter(
    (row) =>
      typeof row.assignmentId === "number" ||
      /assignment|واجب/i.test(row.submissionType ?? ""),
  );
}
