import { useMemo, useState } from "react";
import { statusLabel } from "@/lib/api-format";
import type { ColumnDef } from "@tanstack/react-table";
import { Icon } from "@/components/icons";
import { DataTable } from "@/components/data/DataTable";
import { TonePill } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import { useAdminQuizzes, useDeleteQuiz } from "@/hooks/api/useAdmin";
import { CreateQuizDialog } from "@/portals/admin/components/CreateQuizDialog";
import {
  AddQuizQuestionDialog,
  type QuizTarget,
} from "@/portals/admin/components/AddQuizQuestionDialog";
import { queryFailure } from "@/lib/query-failure";
import { formatNumber } from "@/lib/format";
import type { AdminQuizzes } from "@/api/types/admin";

type QuizRow = AdminQuizzes["quizzes"][number];

export default function QuizzesPage() {
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  /** The quiz a question is being added to, or null. */
  const [addingTo, setAddingTo] = useState<QuizTarget | null>(null);
  const query = useAdminQuizzes();
  const remove = useDeleteQuiz();
  const confirm = useConfirmDelete<QuizRow>();

  const rows = useMemo(() => {
    const all = query.data?.quizzes ?? [];
    const term = search.trim();
    return term === ""
      ? all
      : all.filter(
          (q) =>
            q.quizTitle.includes(term) ||
            q.lessonTitle.includes(term) ||
            q.subjectName.includes(term),
        );
  }, [query.data, search]);

  const columns = useMemo<ColumnDef<QuizRow, unknown>[]>(
    () => [
      {
        id: "index",
        header: "#",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="tabular-nums">{formatNumber(row.index + 1)}</span>
        ),
      },
      { accessorKey: "quizTitle", header: "اسم الكويز" },
      { accessorKey: "lessonTitle", header: "الدرس" },
      { accessorKey: "subjectName", header: "المادة" },
      {
        id: "questions",
        header: "عدد الاسئلة",
        cell: ({ row }) => (
          <span className="tabular-nums">
            {formatNumber(row.original.questionsCount)}
          </span>
        ),
      },
      { accessorKey: "timeText", header: "الوقت" },
      {
        id: "status",
        header: "الحالة",
        enableSorting: false,
        cell: ({ row }) => (
          <TonePill tone={row.original.isPublished ? "success" : "warning"}>
            {statusLabel(row.original.status, row.original.statusText)}
          </TonePill>
        ),
      },
      {
        id: "actions",
        header: "الاجراءات",
        enableSorting: false,
        /* "عرض" and "تعديل" are still gone: this portal has no quiz detail
           screen, and the spec has no route that edits a quiz once created -
           only `POST`, `DELETE` and adding questions. */
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() =>
                setAddingTo({
                  quizId: row.original.quizId,
                  quizTitle: row.original.quizTitle,
                })
              }
              aria-label={`إضافة سؤال إلى ${row.original.quizTitle}`}
            >
              <Icon name="add" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => confirm.ask(row.original)}
              aria-label={`حذف ${row.original.quizTitle}`}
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button onClick={() => setCreating(true)}>
          <Icon name="add" size={18} />
          إضافة اختبار
        </Button>

        <div className="relative w-full max-w-md">
          <Icon
            name="search"
            size={20}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث عن كويز..."
            className="pe-12"
            aria-label="بحث عن كويز"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={query.isPending}
        error={queryFailure(query)}
        pageSize={5}
        emptyState="لا توجد كويزات مطابقة"
        caption={({ total, to }) =>
          `عرض ${formatNumber(to)} من أصل ${formatNumber(total)} كويز`
        }
      />

      <CreateQuizDialog open={creating} onOpenChange={setCreating} />

      <AddQuizQuestionDialog
        quiz={addingTo}
        onOpenChange={(open) => !open && setAddingTo(null)}
      />

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف الكويز"
        description={`سيتم حذف «${confirm.target?.quizTitle ?? ""}» وأسئلته نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() => confirm.target && remove.mutate(confirm.target.quizId, { onSuccess: confirm.dismiss })}
      />
    </div>
  );
}
