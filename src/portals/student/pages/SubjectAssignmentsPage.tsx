import { Fragment, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Skeleton } from "@/components/ui/skeleton";
import { useStudentAssignments } from "@/hooks/api/useStudent";
import { remainingTimeAr } from "@/lib/api-format";
import type { StudentAssignmentRow } from "@/api/types/student";

/** Long-form Arabic date, for the group headings the frame draws. */
const DATE_FMT = new Intl.DateTimeFormat("ar-EG", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/**
 * Per-subject assignments (frame 2123:809).
 *
 * Reached by choosing a subject on the assignments tab. Items are grouped
 * under a date heading rather than repeating the date on every row, and
 * completed items carry a score where the pending ones carry a countdown.
 *
 * The API returns one flat list per student, so the grouping by due date is
 * done here - no endpoint pre-groups it.
 */
export default function StudentSubjectAssignmentsPage() {
  const { subjectId } = useParams();
  const wanted = Number(subjectId);
  const query = useStudentAssignments();

  const { subject, days } = useMemo(() => {
    const rows = (query.data?.assignments ?? []).filter(
      (a) => a.subjectId === wanted,
    );
    const name =
      query.data?.subjects.find((s) => s.subjectId === wanted)?.subjectName ??
      rows[0]?.subjectName ??
      "";

    const byDay = new Map<string, StudentAssignmentRow[]>();
    for (const row of rows) {
      // Bucket by calendar day, keeping the API's order within each.
      const key = row.dueDate.slice(0, 10);
      const list = byDay.get(key);
      if (list) list.push(row);
      else byDay.set(key, [row]);
    }

    return {
      subject: name,
      days: [...byDay.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, items]) => {
          const date = new Date(key);
          return {
            key,
            label: Number.isNaN(date.getTime()) ? key : DATE_FMT.format(date),
            items,
          };
        }),
    };
  }, [query.data, wanted]);

  return (
    <div className="se-page flex flex-col gap-5">
      {/* Back control then heading, both at the inline-start - the right, in
          Arabic. */}
      <div className="flex items-center gap-3">
        <Link
          to="/student/assignments"
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-xs p-1 transition-colors outline-none focus-visible:ring-2"
        >
          <Icon name="chevronStart" size={22} label="العودة للواجبات" />
        </Link>

        {/* Selected subject, marked by the accent rule beneath it. */}
        <span className="border-border bg-card border-b-success relative rounded-md border border-b-4 px-8 py-4 text-base font-bold">
          {subject || "…"}
        </span>
      </div>

      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-[60px] rounded-md" />
            <Skeleton className="h-[60px] rounded-md" />
          </div>
        }
      >
        {() =>
          days.length === 0 ? (
            <EmptyState message="لا توجد واجبات في هذه المادة" />
          ) : (
            <div className="flex flex-col gap-5">
              {days.map((day, i) => (
                <Fragment key={day.key}>
                  {i > 0 ? <hr className="border-border" /> : null}

                  <section className="flex flex-col gap-3">
                    <h2 className="text-primary text-start text-sm font-semibold tabular-nums">
                      {day.label}
                    </h2>

                    {/* The assignment leads at the inline-start, its status
                        closes the row - and inside the card the title comes
                        before the mark for the same reason. */}
                    <ul className="flex flex-col gap-3">
                      {day.items.map((item) => (
                        <li
                          key={item.assignmentId}
                          className="flex items-stretch gap-3"
                        >
                          <Link
                            to={`/student/assignments/${item.subjectId}/${item.assignmentId}`}
                            className="border-border bg-card hover:border-primary/40 focus-visible:ring-ring flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md border px-4 py-3 transition-colors outline-none focus-visible:ring-2"
                          >
                            <span className="min-w-0 flex-1 text-start text-sm">
                              {item.title}
                            </span>
                            {item.questionsCount ? (
                              <span
                                className={cn(
                                  "shrink-0 text-sm font-semibold tabular-nums",
                                  item.isCompleted
                                    ? "text-success"
                                    : "text-muted-foreground",
                                )}
                              >
                                {item.questionsCount}
                              </span>
                            ) : null}
                          </Link>

                          <span
                            className={cn(
                              "border-border flex shrink-0 items-center gap-3 rounded-md border px-4",
                              item.isCompleted
                                ? "text-success"
                                : "text-destructive",
                            )}
                          >
                            <span className="text-sm font-semibold whitespace-nowrap">
                              {item.isCompleted ? "مكتمل" : "غير مكتمل"}
                            </span>
                            <span className="bg-border h-6 w-px" aria-hidden />
                            <span className="text-foreground text-sm tabular-nums">
                              {remainingTimeAr(item.dueDate)}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </Fragment>
              ))}
            </div>
          )
        }
      </QueryBoundary>
    </div>
  );
}
