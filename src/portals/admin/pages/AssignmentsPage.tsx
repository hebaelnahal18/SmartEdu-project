import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Icon } from "@/components/icons";
import { DataTable } from "@/components/data/DataTable";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import { useAdminAssignments } from "@/hooks/api/useAdmin";
import { useDeleteAssignment } from "@/hooks/api/useAssignments";
import { EditAssignmentDialog } from "@/components/forms/EditAssignmentDialog";
import { queryFailure } from "@/lib/query-failure";
import { formatNumber } from "@/lib/format";
import { displayDate, statusLabel } from "@/lib/api-format";
import type { AdminAssignments } from "@/api/types/admin";

type AssignmentRow = AdminAssignments["assignments"][number];

/** Tone per API `status`; the Arabic label is the API's own `statusText`. */
const STATE_TONE: Record<string, PillTone> = {
  Open: "warning",
  Active: "warning",
  Closed: "success",
  Completed: "success",
  Late: "danger",
  Overdue: "danger",
};

/**
 * Admin assignments (ادارة الواجبات), frame 984:1313.
 *
 * The frame is named "Dashboard-homework" in Figma but renders an assignments
 * table - one of several frames in the file whose name does not match its
 * content.
 */
export default function AdminAssignmentsPage() {
  const [search, setSearch] = useState("");
  /** The row being edited, or null. */
  const [editing, setEditing] = useState<number | null>(null);
  const query = useAdminAssignments();
  const remove = useDeleteAssignment();
  const confirm = useConfirmDelete<AssignmentRow>();

  const rows = useMemo(() => {
    const all = query.data?.assignments ?? [];
    const term = search.trim();
    return term === ""
      ? all
      : all.filter(
          (a) =>
            a.title.includes(term) ||
            a.lessonTitle.includes(term) ||
            a.subjectName.includes(term),
        );
  }, [query.data, search]);

  const columns = useMemo<ColumnDef<AssignmentRow, unknown>[]>(
    () => [
      {
        id: "index",
        header: "#",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular-nums">{formatNumber(row.index + 1)}</span>
        ),
      },
      { accessorKey: "title", header: "اسم الواجب" },
      { accessorKey: "lessonTitle", header: "الدرس" },
      {
        id: "dueDate",
        header: "تاريخ التسليم",
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">
            {displayDate(row.original.dueDateText)}
          </span>
        ),
      },
      {
        id: "submissions",
        header: "عدد التسليمات",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatNumber(row.original.submissionsCount)}/
            {formatNumber(row.original.assignedStudentsCount)}
          </span>
        ),
      },
      {
        id: "state",
        header: "الحالة",
        enableSorting: false,
        cell: ({ row }) => (
          <TonePill tone={STATE_TONE[row.original.status] ?? "neutral"}>
            {statusLabel(row.original.status, row.original.statusText)}
          </TonePill>
        ),
      },
      {
        id: "actions",
        header: "الاجراءات",
        enableSorting: false,
        /* The "عرض" button that sat beside these is still gone: this portal has
           no assignment detail screen to give it one. "تعديل" now opens the
           same dialog the teacher portal uses - one record, one form. */
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setEditing(row.original.assignmentId)}
              aria-label={`تعديل ${row.original.title}`}
            >
              <Icon name="edit" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => confirm.ask(row.original)}
              aria-label={`حذف ${row.original.title}`}
            >
              <Icon name="delete" />
            </Button>
          </div>
        ),
      },
    ],
    [remove.isPending, confirm],
  );

  return (
    <div className="flex flex-col gap-5">
      {/* The "اضافة واجب" button that opened this row had no handler and this
          portal has no assignment-authoring form behind it. */}
      <div className="flex flex-wrap items-center justify-end gap-4">
        <div className="relative w-full max-w-md">
          <Icon
            name="search"
            size={20}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث عن الواجب..."
            className="pe-12"
            aria-label="بحث عن الواجب"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={query.isPending}
        error={queryFailure(query)}
        pageSize={5}
        emptyState="لا توجد واجبات مطابقة"
        caption={({ total, to }) =>
          `عرض ${formatNumber(to)} من أصل ${formatNumber(total)} واجب`
        }
      />

      <EditAssignmentDialog
        assignmentId={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف الواجب"
        description={`سيتم حذف «${confirm.target?.title ?? ""}» وتسليماته نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target && remove.mutate(confirm.target.assignmentId, { onSuccess: confirm.dismiss })
        }
      />
    </div>
  );
}
