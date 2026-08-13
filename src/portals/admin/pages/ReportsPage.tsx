import { BarChart } from "@/components/charts/BarChart";
import { PanelCard } from "@/components/data/PanelCard";
import { TrendStatCard } from "@/components/data/TrendStatCard";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/data/EmptyState";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { formatNumber } from "@/lib/format";
import {
  useAdminReports,
  useLevelDistribution,
  useSubjectSuccessRates,
} from "@/hooks/api/useAdmin";

/** Bar colours, cycled by position - the API sends no colour per subject. */
const BAR_COLORS = [
  "var(--se-blue-500)",
  "var(--se-blue-100)",
  "var(--se-green-500)",
  "var(--se-orange-500)",
  "var(--se-violet-400)",
];

/** The three level bands, in the order the frame lists them. */
const LEVELS = [
  { key: "beginner", label: "مبتدئ", color: "var(--se-blue-500)" },
  { key: "intermediate", label: "متوسط", color: "var(--se-green-500)" },
  { key: "advanced", label: "متقدم", color: "var(--se-amber-500)" },
] as const;

export default function ReportsPage() {
  const reports = useAdminReports();
  const subjects = useSubjectSuccessRates();
  const levels = useLevelDistribution();

  return (
    <div className="flex flex-col gap-5">
      <QueryBoundary
        query={reports}
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-[148px] rounded-md" />
            ))}
          </div>
        }
      >
        {(data) => (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <TrendStatCard
              label="نسبة النجاح العامة"
              value={Math.round(data.successRate?.value ?? 0)}
              suffix="%"
              delta={Math.round(data.successRate?.changePercentage ?? 0)}
              periodLabel="من الشهر الماضي"
              icon="reports"
              tone="violet"
            />
            <TrendStatCard
              label="الطلاب النشيطين"
              value={data.activeStudents?.value ?? 0}
              delta={Math.round(data.activeStudents?.changePercentage ?? 0)}
              periodLabel="من الشهر الماضي"
              icon="students"
              tone="teal"
            />
            <TrendStatCard
              label="عدد الكويزات المكتملة"
              value={data.completedQuizzes?.value ?? 0}
              delta={Math.round(data.completedQuizzes?.changePercentage ?? 0)}
              periodLabel="من الشهر الماضي"
              icon="assignments"
              tone="yellow"
            />
          </div>
        )}
      </QueryBoundary>

      <div className="grid items-stretch gap-4 xl:grid-cols-2">
        <PanelCard title="نسبة النجاح حسب الدروس">
          <QueryBoundary
            query={subjects}
            fallback={<Skeleton className="h-[280px] rounded-sm" />}
            isEmpty={(d) => !Array.isArray(d) || d.length === 0}
            empty={<EmptyState message="لا توجد بيانات نجاح بعد" />}
          >
            {(data) => (
              <BarChart
                data={(Array.isArray(data) ? data : []).map((s, i) => ({
                  label: s.subjectName,
                  value: Math.round(s.successRate),
                  color: BAR_COLORS[i % BAR_COLORS.length],
                }))}
                height={280}
              />
            )}
          </QueryBoundary>
        </PanelCard>

        <PanelCard title="توزيع الطلاب حسب المستوى">
          <QueryBoundary
            query={levels}
            fallback={<Skeleton className="h-[200px] rounded-sm" />}
          >
            {(data) => (
              <ul className="flex flex-col justify-center gap-5 py-6">
                {LEVELS.map((level) => (
                  <li key={level.key} className="flex items-center gap-4">
                    <span
                      className="size-4 shrink-0 rounded-full"
                      style={{ background: level.color }}
                    />
                    <span className="flex-1 text-base">{level.label}</span>
                    <span className="text-base font-semibold tabular-nums">
                      {formatNumber(Math.round(data?.[level.key] ?? 0))}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </QueryBoundary>
        </PanelCard>
      </div>
    </div>
  );
}
