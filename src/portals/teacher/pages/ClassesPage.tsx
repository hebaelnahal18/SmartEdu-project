import { useState } from "react";
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { ClassCard } from "@/portals/teacher/components/ClassCard";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { useTeacherClasses } from "@/hooks/api/useTeacher";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";

const num = (n: number) => formatNumber(n, "arabic");

/**
 * Classes (الفصول), frame 2906:4486.
 *
 * The subject heads the screen, a term switch sits beneath it, and the grades
 * are artwork cards.
 *
 * The subject and the cards come from `/api/TeacherDashboard/classes`. The
 * switch under the heading stays local and selects among the academic years
 * actually present - the API exposes `academicYear` per class and no endpoint
 * accepts a term filter - and hides itself when there is only one.
 */
export default function TeacherClassesPage() {
  const query = useTeacherClasses();
  const [year, setYear] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الفصول" />

      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-7 w-40" />
            <Skeleton className="mx-auto h-11 w-full max-w-sm rounded-full" />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-56 rounded-md" />
              ))}
            </div>
          </div>
        }
      >
        {(data) => {
          const years = [...new Set(data.classes.map((c) => c.academicYear))];
          const active = year ?? years[0] ?? null;
          const shown = active
            ? data.classes.filter((c) => c.academicYear === active)
            : data.classes;

          return (
            <>
              <h2 className="text-start text-xl font-bold">
                {data.teacher.specialization}
              </h2>

              {/* Segmented switch. A radio group rather than buttons: exactly
                  one option is selected at a time. */}
              {years.length > 1 ? (
                <div
                  role="radiogroup"
                  aria-label="السنة الدراسية"
                  className="border-border mx-auto flex w-full max-w-sm rounded-full border p-1"
                >
                  {years.map((option) => {
                    const isActive = active === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => setYear(option)}
                        className={cn(
                          "flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                          "focus-visible:ring-ring outline-none focus-visible:ring-2",
                          isActive
                            ? "bg-brand-blue text-white"
                            : "text-foreground hover:bg-muted",
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {shown.length === 0 ? (
                <EmptyState message="لا توجد فصول مسندة إليك بعد" />
              ) : (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((classroom) => (
                    <li
                      key={`${classroom.schoolClassId}-${classroom.subjectId}`}
                    >
                      <ClassCard
                        to={`/teacher/classes/${classroom.schoolClassId}`}
                        grade={classroom.gradeLevel}
                        subject={classroom.subjectName}
                        teacher={data.teacher.fullName}
                        caption={`${num(classroom.studentsCount)} طالب`}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
