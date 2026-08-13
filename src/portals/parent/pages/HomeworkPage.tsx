import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { PanelCard } from "@/components/data/PanelCard";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { ChildHeader } from "@/portals/parent/components/ChildHeader";
import { TermBar } from "@/portals/parent/components/TermBar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AssignmentDetailDrawer } from "@/portals/parent/components/AssignmentDetailDrawer";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { STATUS_TONE } from "@/components/data/tones";
import { useSelectedChild } from "@/portals/parent/useSelectedChild";
import { useGuardianAssignments } from "@/hooks/api/useGuardian";
import { displayDate, timeAr, statusKey, statusLabel } from "@/lib/api-format";

type Tone = keyof typeof STATUS_TONE;

/**
 * Assignment status, normalised.
 *
 * Tab values are `statusKey`ed spellings of the API's own `status`, which
 * arrives as both `InProgress` and `"In Progress"`.
 */

const TABS = [
  { value: "all", label: "الكل" },
  { value: "completed", label: "مكتملة" },
  { value: "inprogress", label: "قيد التنفيذ" },
  { value: "late", label: "متأخرة" },
] as const;

const STATUS_PILL: Record<string, PillTone> = {
  completed: "success",
  submitted: "success",
  inprogress: "info",
  pending: "info",
  notstarted: "info",
  late: "danger",
  overdue: "danger",
};

export default function ParentHomeworkPage() {
  const { list, child, studentId, select, childrenError } = useSelectedChild();
  const query = useGuardianAssignments(studentId);

  const [tab, setTab] = useState("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [subject, setSubject] = useState("all");

  const assignments = useMemo(
    () => query.data?.assignments ?? [],
    [query.data],
  );

  const subjects = useMemo(
    () => [
      ...new Map(
        assignments.map((a) => [a.subjectId, a.subjectName] as const),
      ).entries(),
    ],
    [assignments],
  );

  const rows = useMemo(
    () =>
      assignments.filter(
        (a) =>
          (tab === "all" || statusKey(a.status) === tab) &&
          (subject === "all" || String(a.subjectId) === subject),
      ),
    [assignments, tab, subject],
  );

  const summary = query.data?.summary;
  const stats: {
    label: string;
    value: number;
    note: string;
    tone: Tone;
    icon: IconName;
  }[] = [
    {
      label: "إجمالي الواجبات",
      value: summary?.totalAssignments ?? 0,
      note: "خلال الفترة",
      tone: "neutral",
      icon: "assignments",
    },
    {
      label: "مكتملة",
      value: summary?.completed ?? 0,
      note: "تم التسليم",
      tone: "success",
      icon: "success",
    },
    {
      label: "قيد التنفيذ",
      value: summary?.inProgress ?? 0,
      note: "لم تُسلَّم بعد",
      tone: "info",
      icon: "clock",
    },
    {
      label: "متأخرة",
      value: summary?.late ?? 0,
      note: "تجاوزت الموعد",
      tone: "warning",
      icon: "danger",
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <TermBar filters={query.data?.filters} />
      <ChildHeader
        child={child}
        children={list}
        onChange={select}
        variant="compact"
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <article
            key={stat.label}
            className="border-border bg-card flex items-center justify-between gap-4 rounded-md border p-5"
          >
            <div className="min-w-0">
              <p className="text-base font-medium">{stat.label}</p>
              <p
                className={cn(
                  "mt-2 text-2xl font-bold tabular-nums",
                  stat.tone === "success" && "text-success",
                  stat.tone === "info" && "text-brand-blue",
                  stat.tone === "warning" && "text-warning",
                  stat.tone === "neutral" && "text-foreground",
                )}
              >
                {query.isPending ? "—" : formatNumber(stat.value)}
              </p>
              <p className="text-muted-foreground mt-0.5 text-sm">{stat.note}</p>
            </div>
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-full",
                STATUS_TONE[stat.tone],
              )}
            >
              <Icon name={stat.icon} size={24} />
            </span>
          </article>
        ))}
      </div>

      <PanelCard title="الواجبات" bodyClassName="px-0 pb-0">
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

          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger className="w-40" aria-label="المادة">
              <SelectValue placeholder="جميع المواد" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع المواد</SelectItem>
              {subjects.map(([id, name]) => (
                <SelectItem key={id} value={String(id)}>
                  {name}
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
          {() => (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {[
                    "الواجب",
                    "المادة",
                    "تاريخ التسليم",
                    "الحالة",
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
                {rows.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell
                      colSpan={5}
                      className="text-muted-foreground h-32 text-center"
                    >
                      لا توجد واجبات في هذه الحالة
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => {
                    const key = statusKey(row.status);
                    const isLate = key === "late" || key === "overdue";
                    return (
                      <TableRow key={row.assignmentId}>
                        <TableCell className="font-medium">
                          {row.title}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {row.subjectName}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="block text-sm">
                            {displayDate(row.dueDateText)}
                          </span>
                          <span
                            className={cn(
                              "block text-xs",
                              isLate
                                ? "text-destructive"
                                : "text-muted-foreground",
                            )}
                          >
                            ({timeAr(row.dueDate)})
                          </span>
                        </TableCell>
                        <TableCell>
                          <TonePill tone={STATUS_PILL[key] ?? "neutral"}>
                            {statusLabel(row.status, row.statusText)}
                          </TonePill>
                        </TableCell>
                        <TableCell className="text-sm">
                          {/* The list carries a one-line description; the
                              teacher's notes, the progress stages and the
                              attachments only come from
                              `/assignments/details/{id}`, so the cell opens
                              that rather than repeating what is already in the
                              row. */}
                          <Button
                            variant="ghost"
                            size="xs"
                            onClick={() => setOpenId(row.assignmentId)}
                          >
                            عرض التفاصيل
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          )}
        </QueryBoundary>
      </PanelCard>

      <AssignmentDetailDrawer
        assignmentId={openId}
        onClose={() => setOpenId(null)}
      />
    </div>
  );
}
