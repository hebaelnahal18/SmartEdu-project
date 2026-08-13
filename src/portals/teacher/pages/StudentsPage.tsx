import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Icon, type IconName } from "@/components/icons";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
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
import { ProgressBar } from "@/components/data/ProgressBar";
import { useTeacherStudents } from "@/hooks/api/useTeacher";
import { displayDate } from "@/lib/api-format";

const num = (n: number) => formatNumber(n, "arabic");

const SUMMARY_TILE = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-surface-teal text-success",
  warning: "bg-surface-yellow text-warning",
  danger: "bg-brand-pink-50 text-destructive",
} as const;

/**
 * Risk presentation, keyed by the API's own `riskStatus` values.
 *
 * The API sends the Arabic label in `riskText`, so only the tone and the bar
 * colour are decided here - and both track the same band, so the figure and
 * the bar always agree.
 */
const RISK_STYLE: Record<string, { tone: PillTone; bar: string }> = {
  Stable: { tone: "success", bar: "bg-success" },
  Low: { tone: "success", bar: "bg-success" },
  Medium: { tone: "warning", bar: "bg-brand-violet" },
  NeedsMonitoring: { tone: "warning", bar: "bg-brand-violet" },
  High: { tone: "danger", bar: "bg-destructive" },
  AtRisk: { tone: "danger", bar: "bg-destructive" },
};

const FALLBACK_RISK = { tone: "neutral" as PillTone, bar: "bg-muted" };

export default function TeacherStudentsPage() {
  const [query, setQuery] = useState("");
  const [risk, setRisk] = useState("all");

  const students = useTeacherStudents();

  const rows = useMemo(() => {
    const all = students.data?.students ?? [];
    const term = query.trim();
    return all.filter(
      (s) =>
        (risk === "all" || s.riskStatus === risk) &&
        (term === "" ||
          s.fullName.includes(term) ||
          s.studentNumber.includes(term)),
    );
  }, [students.data, query, risk]);

  const summary = students.data?.summary;
  const stats: {
    id: string;
    label: string;
    value: number;
    note: string;
    tone: keyof typeof SUMMARY_TILE;
    icon: IconName;
  }[] = [
    {
      id: "total",
      label: "إجمالي الطلاب",
      value: summary?.totalStudents ?? 0,
      note: "في فصولك",
      tone: "neutral",
      icon: "students",
    },
    {
      id: "low",
      label: "مستوى خطر منخفض",
      value: summary?.lowRiskStudents ?? 0,
      note: "أداء مستقر",
      tone: "success",
      icon: "students",
    },
    {
      id: "medium",
      label: "مستوى خطر متوسط",
      value: summary?.mediumRiskStudents ?? 0,
      note: "يحتاج متابعة",
      tone: "warning",
      icon: "danger",
    },
    {
      id: "high",
      label: "مستوى خطر مرتفع",
      value: summary?.highRiskStudents ?? 0,
      note: "يحتاج تدخلًا",
      tone: "danger",
      icon: "danger",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الطلاب" />

      <h2 className="text-xl font-semibold">الطلاب</h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.id}
            className="border-border bg-card flex items-center justify-between gap-4 rounded-md border p-5"
          >
            <div className="min-w-0">
              <p className="text-base font-medium">{stat.label}</p>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {students.isPending ? "—" : num(stat.value)}
              </p>
              <p className="text-muted-foreground mt-0.5 text-xs">
                {stat.note}
              </p>
            </div>
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-sm",
                SUMMARY_TILE[stat.tone],
              )}
            >
              <Icon name={stat.icon} size={24} />
            </span>
          </article>
        ))}
      </div>

      <div className="border-border bg-card flex flex-col gap-4 rounded-md border p-5">
        <div className="flex flex-wrap items-center gap-3">
          {/* Decoration beside the risk filter that actually works. */}
          <Button
            variant="outline"
            size="sm"
            disabled
            title="لا توجد خيارات تصفية إضافية"
          >
            <Icon name="filter" size={16} />
            تصفية
          </Button>

          <Select value={risk} onValueChange={setRisk}>
            <SelectTrigger className="w-40" aria-label="مستوى الخطر">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">مستوى الخطر: الكل</SelectItem>
              {/* Options come from the values the API actually returned, so
                  the filter can never offer a band that does not exist. */}
              {[
                ...new Set(
                  (students.data?.students ?? []).map((s) => s.riskStatus),
                ),
              ].map((value) => (
                <SelectItem key={value} value={value}>
                  {students.data?.students.find((s) => s.riskStatus === value)
                    ?.riskText ?? value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative min-w-56 flex-1">
            <Icon
              name="search"
              size={18}
              className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث عن طالب..."
              className="pe-11"
              aria-label="بحث عن طالب"
            />
          </div>
        </div>

        <QueryBoundary
          query={students}
          fallback={<Skeleton className="h-64 rounded-sm" />}
        >
          {() => (
            <Table containerClassName="rounded-sm border border-border">
              <TableHeader className="bg-muted">
                <TableRow className="hover:bg-transparent">
                  {[
                    "الطالب",
                    "الفصل",
                    "الحالة",
                    "الأداء الأكاديمي",
                    "مستوى الخطر",
                    "تاريخ الانضمام",
                    "الإجراءات",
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
                      لا يوجد طلاب مطابقون
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((student) => {
                    const style =
                      RISK_STYLE[student.riskStatus] ?? FALLBACK_RISK;
                    return (
                      <TableRow key={student.studentId}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9">
                              <AvatarFallback>
                                {student.fullName.slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-semibold whitespace-nowrap">
                              {student.fullName}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {student.displayClassName || student.className}
                        </TableCell>
                        <TableCell>
                          <TonePill
                            tone={
                              student.status === "Active"
                                ? "success"
                                : "neutral"
                            }
                          >
                            {student.statusText}
                          </TonePill>
                        </TableCell>
                        <TableCell className="min-w-40">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="tabular-nums">
                              {num(Math.round(student.academicPerformance))}٪
                            </span>
                            <span className="text-muted-foreground">
                              الدرجة
                            </span>
                          </div>
                          {/* No label: the score is in text directly above. */}
                          <ProgressBar
                            value={Math.round(student.academicPerformance)}
                            size="sm"
                            barClassName={style.bar}
                            className="mt-1"
                          />
                        </TableCell>
                        <TableCell>
                          <TonePill tone={style.tone}>
                            {student.riskText}
                          </TonePill>
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {displayDate(student.joinedAtText)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              asChild
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`عرض ${student.fullName}`}
                            >
                              <Link
                                to={`/teacher/students/${student.studentId}`}
                              >
                                <Icon name="view" />
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </QueryBoundary>
      </div>
    </div>
  );
}
