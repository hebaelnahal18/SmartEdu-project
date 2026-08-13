import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { remainingTimeAr } from "@/lib/api-format";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudentAssignments } from "@/hooks/api/useStudent";

const num = (n: number) => formatNumber(n, "arabic");

/**
 * Subject accents, by the file's palette.
 *
 * The subject *list* comes from the API - it is whatever this student is
 * enrolled in - so only the colours live here, cycled by position. Keying them
 * to subject ids would break the moment the school added a subject.
 */
const ACCENTS = [
  { accent: "bg-success", tile: "bg-surface-teal text-success" },
  { accent: "bg-brand-pink-700", tile: "bg-brand-pink-50 text-brand-pink-700" },
  { accent: "bg-warning", tile: "bg-surface-yellow text-warning" },
  { accent: "bg-brand-blue", tile: "bg-surface-blue text-brand-blue" },
  { accent: "bg-brand-pink", tile: "bg-brand-pink-50 text-brand-pink" },
];

export default function StudentAssignmentsPage() {
  const [subject, setSubject] = useState<number | null>(null);
  const query = useStudentAssignments();

  const subjects = useMemo(
    () =>
      (query.data?.subjects ?? []).map((s, i) => ({
        ...s,
        ...ACCENTS[i % ACCENTS.length],
      })),
    [query.data],
  );

  const rows = useMemo(() => {
    const all = query.data?.assignments ?? [];
    return subject === null ? all : all.filter((a) => a.subjectId === subject);
  }, [query.data, subject]);

  return (
    <div className="se-page flex flex-col gap-5">
      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-[60px] rounded-md" />
            <Skeleton className="h-[340px] rounded-lg" />
          </div>
        }
      >
        {(data) => (
          <>
            {/* Subject filter. Horizontally scrollable inside its own
                container so a long subject list never makes the page scroll
                sideways. */}
            <div
              role="group"
              aria-label="تصفية حسب المادة"
              className="flex gap-3 overflow-x-auto pb-2"
            >
              {subjects.map((item) => {
                const isActive = subject === item.subjectId;
                return (
                  <button
                    key={item.subjectId}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSubject(isActive ? null : item.subjectId)}
                    className={cn(
                      "border-border bg-card relative min-w-32 shrink-0 overflow-hidden rounded-md border px-4 py-4 text-base font-semibold transition-colors",
                      "focus-visible:ring-ring outline-none focus-visible:ring-2",
                      isActive ? "border-primary" : "hover:border-primary/40",
                    )}
                  >
                    {item.subjectName}
                    <span
                      className={cn(
                        "absolute inset-x-0 bottom-0 h-1.5",
                        item.accent,
                      )}
                      aria-hidden
                    />
                  </button>
                );
              })}
            </div>

            {/* The chips filter in place, as this frame draws them. Selecting
                one also reveals the way through to that subject's own screen
                (frame 2123:809), which otherwise has no entry point. */}
            {subject !== null ? (
              <Link
                to={`/student/assignments/${subject}`}
                className="text-primary flex items-center justify-end gap-1 text-sm font-semibold hover:underline"
              >
                عرض كل واجبات المادة
                <span aria-hidden>‹</span>
              </Link>
            ) : null}

            <section className="border-border overflow-hidden rounded-lg border">
              <h2 className="bg-primary text-primary-foreground py-4 text-center text-lg font-bold">
                احدث الواجبات
              </h2>

              {rows.length === 0 ? (
                <EmptyState
                  message={
                    subject === null
                      ? "لا توجد واجبات بعد"
                      : "لا توجد واجبات في هذه المادة"
                  }
                  className="bg-card"
                />
              ) : (
                /* Reading order, and therefore DOM order: the subject tile
                   leads at the inline-start - the right, in Arabic - then the
                   title, and the status closes the row at the left. Listed the
                   other way round the tile was stranded on the far left. */
                <ul className="bg-card divide-border divide-y">
                  {rows.map((row) => {
                    const meta = subjects.find(
                      (s) => s.subjectId === row.subjectId,
                    );
                    return (
                      <li key={row.assignmentId}>
                        <Link
                          to={`/student/assignments/${row.subjectId}/${row.assignmentId}`}
                          className="hover:bg-muted/40 focus-visible:ring-ring flex items-center gap-3 p-4 outline-none focus-visible:ring-2"
                        >
                          <span
                            className={cn(
                              "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                              meta?.tile ?? ACCENTS[0].tile,
                            )}
                            aria-hidden
                          >
                            {row.subjectName.slice(0, 1)}
                          </span>

                          <span className="min-w-0 flex-1 text-start text-sm font-medium">
                            {row.title}
                          </span>

                          <span
                            className={cn(
                              "border-border flex shrink-0 items-center gap-3 rounded-sm border px-3 py-2",
                              row.isCompleted
                                ? "text-success"
                                : "text-destructive",
                            )}
                          >
                            <span className="text-sm font-semibold">
                              {row.isCompleted ? "مكتمل" : "غير مكتمل"}
                            </span>
                            <span className="bg-border h-5 w-px" aria-hidden />
                            <span className="text-foreground text-sm tabular-nums">
                              {remainingTimeAr(row.dueDate)}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <p className="text-muted-foreground text-center text-sm">
              {`${num(data.summary.pendingAssignments)} واجبات غير مكتملة`}
            </p>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
