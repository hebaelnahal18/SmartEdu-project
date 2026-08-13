import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Icon } from "@/components/icons";
import { DataTable } from "@/components/data/DataTable";
import { StatCard } from "@/components/data/StatCard";
import { StatusBadge } from "@/components/data/StatusBadge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreateGuardianDialog } from "@/portals/admin/components/CreateGuardianDialog";
import { EditGuardianDialog } from "@/portals/admin/components/EditGuardianDialog";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import { useAdminGuardians, useDeleteGuardian } from "@/hooks/api/useAdmin";
import { queryFailure } from "@/lib/query-failure";
import { formatNumber } from "@/lib/format";
import { statusLabel } from "@/lib/api-format";
import type { GuardianRow } from "@/api/types/admin";

/**
 * Guardians.
 *
 * The portal had no screen for these at all: the sidebar's "اولياء الامور" link
 * pointed at a route that did not exist, so the only thing it did was render
 * the 404 page, and the link was removed with the endpoint noted as
 * unintegrated. This is that screen.
 *
 * It reads `GET /api/Guardians`, which - unlike the `Students` and `Teachers`
 * collections - publishes no response schema. So every cell tolerates an
 * absent field and the body is checked for being an array before it is read;
 * a shape this screen has not been shown must not take the portal down.
 */
const dash = "—";

export default function GuardiansPage() {
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  /** The row being edited, or null. */
  const [editing, setEditing] = useState<GuardianRow | null>(null);

  const query = useAdminGuardians();
  const remove = useDeleteGuardian();
  const confirm = useConfirmDelete<GuardianRow>();

  /* `?? []` is not enough: the endpoint is undocumented, so a wrapped object or
     a bare string would reach `.filter` and take the screen down. */
  const all = useMemo(
    () => (Array.isArray(query.data) ? query.data : []),
    [query.data],
  );

  const rows = useMemo(() => {
    const term = search.trim();
    if (term === "") return all;
    return all.filter((guardian) =>
      [guardian.fullName, guardian.identifier, guardian.email, guardian.phoneNumber]
        .filter(Boolean)
        .some((field) => String(field).includes(term)),
    );
  }, [all, search]);

  const columns = useMemo<ColumnDef<GuardianRow, unknown>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: "الاسم",
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              <AvatarFallback>
                {(row.original.fullName ?? "").slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <span className="font-medium">{row.original.fullName || dash}</span>
          </div>
        ),
      },
      {
        accessorKey: "identifier",
        header: "رقم الهوية",
        cell: ({ row }) => (
          <span className="tabular-nums">{row.original.identifier || dash}</span>
        ),
      },
      {
        accessorKey: "email",
        header: "البريد الإلكتروني",
        cell: ({ row }) => (
          <span dir="auto">{row.original.email || dash}</span>
        ),
      },
      {
        accessorKey: "phoneNumber",
        header: "رقم الهاتف",
        cell: ({ row }) => (
          <span dir="auto" className="tabular-nums">
            {row.original.phoneNumber || dash}
          </span>
        ),
      },
      {
        accessorKey: "relationshipToStudent",
        header: "صلة القرابة",
        cell: ({ row }) => row.original.relationshipToStudent || dash,
      },
      {
        id: "status",
        header: "الحالة",
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status ? (
            <StatusBadge
              tone={
                row.original.status.toLowerCase() === "active"
                  ? "success"
                  : "neutral"
              }
            >
              {statusLabel(row.original.status)}
            </StatusBadge>
          ) : (
            dash
          ),
      },
      {
        id: "actions",
        header: "الاجراءات",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setEditing(row.original)}
              aria-label={`تعديل ${row.original.fullName ?? ""}`}
            >
              <Icon name="edit" />
            </Button>
            {/* Removing a guardian detaches the children linked to them and
                cannot be undone, so it asks first - the same guard the students
                and teachers tables use. */}
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => confirm.ask(row.original)}
              aria-label={`حذف ${row.original.fullName ?? ""}`}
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
          إضافة ولي أمر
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
            placeholder="ابحث عن ولي أمر"
            aria-label="ابحث عن ولي أمر"
            className="pe-12"
          />
        </div>
      </div>

      {/* One figure, and it is counted here rather than read from a summary
          block: this endpoint reports no totals of its own. */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="اجمالي أولياء الأمور"
          value={all.length}
          unit="ولي أمر"
          icon="parents"
          tone="violet"
        />
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={query.isPending}
        error={queryFailure(query)}
        emptyState="لا يوجد أولياء أمور مطابقون"
        pageSize={10}
        maxHeight={560}
        caption={({ total, to }) =>
          `عرض ${formatNumber(to)} من أصل ${formatNumber(total)} ولي أمر`
        }
      />

      <CreateGuardianDialog open={creating} onOpenChange={setCreating} />

      <EditGuardianDialog
        guardian={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف ولي الأمر"
        description={`سيُحذف «${confirm.target?.fullName ?? ""}» نهائيًا ويُفصل عن الطلاب المرتبطين به. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          typeof confirm.target?.id === "number" &&
          remove.mutate(confirm.target.id, { onSuccess: confirm.dismiss })
        }
      />
    </div>
  );
}
