import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { CreateAssignmentDialog } from "@/portals/teacher/components/CreateAssignmentDialog";
import { EditAssignmentDialog } from "@/components/forms/EditAssignmentDialog";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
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
import { formatNumber } from "@/lib/format";
import { ProgressBar } from "@/components/data/ProgressBar";
import { useTeacherAssignments } from "@/hooks/api/useTeacher";
import { useDeleteAssignment } from "@/hooks/api/useAssignments";
import { displayDate, statusLabel } from "@/lib/api-format";
import type { TeacherAssignments } from "@/api/types/teacher";

type AssignmentRow = TeacherAssignments["assignments"][number];

const num = (n: number) => formatNumber(n, "arabic");

/**
 * Status presentation, keyed by the API's `status`.
 *
 * The Arabic label is the API's own `statusText`, so only the tone and the bar
 * colour are decided here.
 */
const STATE_STYLE: Record<string, { tone: PillTone; bar: string }> = {
  Open: { tone: "warning", bar: "bg-warning" },
  Active: { tone: "warning", bar: "bg-warning" },
  Pending: { tone: "warning", bar: "bg-warning" },
  Late: { tone: "danger", bar: "bg-destructive" },
  Overdue: { tone: "danger", bar: "bg-destructive" },
  Closed: { tone: "success", bar: "bg-success" },
  Submitted: { tone: "success", bar: "bg-success" },
  Completed: { tone: "success", bar: "bg-success" },
};

const FALLBACK_STATE = { tone: "neutral" as PillTone, bar: "bg-muted" };

/** The date chip the frame draws needs day and month separately. */
const DAY_FMT = new Intl.DateTimeFormat("ar-EG", { day: "2-digit" });
const MONTH_FMT = new Intl.DateTimeFormat("ar-EG", { month: "short" });

export default function TeacherAssignmentsPage() {
  const [query, setQuery] = useState("");
  const [klass, setKlass] = useState("all");
  const [creating, setCreating] = useState(false);
  /** The row being edited, or null. */
  const [editing, setEditing] = useState<number | null>(null);

  const assignments = useTeacherAssignments();
  const remove = useDeleteAssignment();
  const confirm = useConfirmDelete<AssignmentRow>();

  const rows = useMemo(() => {
    const all = assignments.data?.assignments ?? [];
    const term = query.trim();
    return all.filter(
      (a) =>
        (klass === "all" || String(a.schoolClassId) === klass) &&
        (term === "" || a.title.includes(term) || a.subjectName.includes(term)),
    );
  }, [assignments.data, query, klass]);

  return (
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الواجبات" />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-semibold">الواجبات</h2>
        <Button onClick={() => setCreating(true)}>
          <Icon name="add" />
          إضافة واجب
        </Button>
      </div>

      <CreateAssignmentDialog open={creating} onOpenChange={setCreating} />
      <EditAssignmentDialog
        assignmentId={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />
      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف الواجب"
        description={`سيُحذف «${confirm.target?.title ?? ""}» وتسليماته نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target &&
          remove.mutate(confirm.target.assignmentId, {
            onSuccess: confirm.dismiss,
          })
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Select value={klass} onValueChange={setKlass}>
          <SelectTrigger className="w-40" aria-label="الصف">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الصفوف</SelectItem>
            {/* The teacher's own classes, as the API reports them. */}
            {(assignments.data?.classes ?? []).map((c) => (
              <SelectItem key={c.schoolClassId} value={String(c.schoolClassId)}>
                {c.className}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative min-w-64 flex-1">
          <Icon
            name="search"
            size={18}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث في الدروس..."
            className="pe-11"
            aria-label="بحث في الواجبات"
          />
        </div>
      </div>

      <QueryBoundary
        query={assignments}
        fallback={<Skeleton className="h-64 rounded-md" />}
      >
        {() => (
          <Table containerClassName="rounded-md border border-border">
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                {[
                  "اسم الملف",
                  "الصف",
                  "المسلّم",
                  "تاريخ التسليم",
                  "الحالة",
                  "التقدم",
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
                    لا توجد واجبات مطابقة
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const style = STATE_STYLE[row.status] ?? FALLBACK_STATE;
                  const due = new Date(row.dueDate);
                  const valid = !Number.isNaN(due.getTime());
                  return (
                    <TableRow key={row.assignmentId}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <span className="border-border text-brand-violet flex size-11 shrink-0 flex-col items-center justify-center rounded-sm border text-xs font-bold tabular-nums">
                            <span>{valid ? DAY_FMT.format(due) : "—"}</span>
                            <span className="text-muted-foreground">
                              {valid ? MONTH_FMT.format(due) : ""}
                            </span>
                          </span>
                          <span className="min-w-0">
                            <span className="block font-semibold">
                              {row.title}
                            </span>
                            <span className="text-muted-foreground block text-xs">
                              {row.subjectName}
                            </span>
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {row.className}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <span className="block text-sm tabular-nums">
                          {row.submittedText}
                        </span>
                        <span className="text-muted-foreground block text-xs tabular-nums">
                          {displayDate(row.createdAtText)}
                        </span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {displayDate(row.dueDateText)}
                      </TableCell>
                      <TableCell>
                        <TonePill tone={style.tone}>{statusLabel(row.status, row.statusText)}</TonePill>
                      </TableCell>
                      <TableCell className="min-w-32">
                        <p className="text-xs font-semibold tabular-nums">
                          {num(row.submittedCount)}/
                          {num(row.assignedStudentsCount)}
                        </p>
                        {/* No label: the submitted/total count is in the line
                            above, so labelling the bar would say it twice. */}
                        <ProgressBar
                          value={Math.round(row.progressPercentage)}
                          size="sm"
                          barClassName={style.bar}
                          className="mt-1"
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setEditing(row.assignmentId)}
                            aria-label={`تعديل ${row.title} - ${row.className}`}
                          >
                            <Icon name="edit" />
                          </Button>
                          {/* Deleting an assignment takes its submissions with
                              it and there is no undo anywhere in the API, so it
                              asks first rather than firing on a stray tap. */}
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="text-destructive"
                            disabled={remove.isPending}
                            onClick={() => confirm.ask(row)}
                            aria-label={`حذف ${row.title} - ${row.className}`}
                          >
                            <Icon name="delete" />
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
  );
}
