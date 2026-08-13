import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { Icon } from "@/components/icons";
import { DataTable } from "@/components/data/DataTable";
import { StatCard } from "@/components/data/StatCard";
import { StatusBadge } from "@/components/data/StatusBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import { useAdminTeachers, useDeleteTeacher } from "@/hooks/api/useAdmin";
import { CreateTeacherDialog } from "@/portals/admin/components/CreateTeacherDialog";
import { EditTeacherDialog } from "@/portals/admin/components/EditTeacherDialog";
import { accountStatusTone } from "@/portals/admin/status-tone";
import { queryFailure } from "@/lib/query-failure";
import { formatNumber } from "@/lib/format";
import { statusLabel, lastLoginLabel } from "@/lib/api-format";
import type { AdminTeachers } from "@/api/types/admin";

type TeacherRow = AdminTeachers["teachers"][number];

export default function TeachersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [specialization, setSpecialization] = useState("all");
  const [creating, setCreating] = useState(false);
  /** The row being edited, or null. */
  const [editing, setEditing] = useState<number | null>(null);

  const query = useAdminTeachers();
  const remove = useDeleteTeacher();
  const confirm = useConfirmDelete<TeacherRow>();

  const rows = useMemo(() => {
    const all = query.data?.teachers ?? [];
    const term = search.trim();
    return all.filter(
      (t) =>
        (status === "all" || t.status === status) &&
        (specialization === "all" || t.specialization === specialization) &&
        (term === "" || t.fullName.includes(term) || t.email.includes(term)),
    );
  }, [query.data, search, status, specialization]);

  const columns = useMemo<ColumnDef<TeacherRow, unknown>[]>(
    () => [
      {
        accessorKey: "fullName",
        header: "الاسم",
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              {row.original.imageUrl ? (
                <AvatarImage src={row.original.imageUrl} alt="" />
              ) : null}
              <AvatarFallback>
                {(row.original.fullName ?? "").slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <span className="font-medium">{row.original.fullName}</span>
          </div>
        ),
      },
      { accessorKey: "identifier", header: "رقم الهوية" },
      { accessorKey: "subjectName", header: "المادة" },
      { accessorKey: "specialization", header: "التخصص" },
      { accessorKey: "phoneNumber", header: "رقم الهاتف" },
      {
        id: "status",
        header: "الحالة",
        enableSorting: false,
        cell: ({ row }) => (
          <StatusBadge tone={accountStatusTone(row.original.status)}>
            {statusLabel(row.original.status, row.original.statusText)}
          </StatusBadge>
        ),
      },
      {
        id: "lastLogin",
        header: "اخر تسجيل دخول",
        cell: ({ row }) =>
          lastLoginLabel(row.original.lastLoginAt, row.original.lastLoginAtText),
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
              onClick={() => setEditing(row.original.teacherId)}
              aria-label={`تعديل ${row.original.fullName}`}
            >
              <Icon name="edit" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-destructive"
              disabled={remove.isPending}
              onClick={() => confirm.ask(row.original)}
              aria-label={`حذف ${row.original.fullName}`}
            >
              <Icon name="delete" />
            </Button>
          </div>
        ),
      },
    ],
    [remove.isPending, confirm],
  );

  const summary = query.data?.summary;

  return (
    <div className="flex flex-col gap-5">
      {/* This button was removed once, when it had no handler and no creation
          form behind it. `POST /api/Teachers` is now wired. */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button onClick={() => setCreating(true)}>
          <Icon name="add" size={18} />
          إضافة معلم
        </Button>

        <div className="relative w-full max-w-md">
          <Icon
            name="search"
            size={20}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
          />
          {/* A placeholder is not an accessible name: it disappears on focus
              and is not exposed as a label. */}
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن معلم"
            aria-label="ابحث عن معلم"
            className="pe-12"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="اجمالي المعلمين"
          value={summary?.totalTeachers ?? 0}
          unit="معلم/معلمة"
          icon="teachers"
          tone="violet"
        />
        <StatCard
          label="المعلمون النشطون"
          value={summary?.activeTeachers ?? 0}
          unit="نشط"
          icon="teachers"
          tone="teal"
        />
        <StatCard
          label="غير النشطين"
          value={summary?.inactiveTeachers ?? 0}
          unit="معلم/معلمة"
          icon="teachers"
          tone="yellow"
        />
        <StatCard
          label="في إجازة"
          value={summary?.onLeaveTeachers ?? 0}
          unit="معلم/معلمة"
          icon="teachers"
          tone="blue"
        />
      </div>

      {/* Menus come from the API's own `filters` block, so neither can offer a
          status or a specialization the data does not contain. */}
      <div className="flex flex-wrap gap-3">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44" aria-label="الحالة">
            <SelectValue placeholder="كل الحالات" />
          </SelectTrigger>
          <SelectContent>
            {/* The API's own list opens with `{value:"All"}`. Rendered next to
                this one the menu offered two indistinguishable
                everything-options, and picking the API's filtered on the
                literal string "All" - which matches no teacher, so the table
                went empty. Its own entry is dropped. */}
            <SelectItem value="all">كل الحالات</SelectItem>
            {(query.data?.filters?.statuses ?? [])
              .filter((s) => s.value.toLowerCase() !== "all")
              .map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.text}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>

        <Select value={specialization} onValueChange={setSpecialization}>
          <SelectTrigger className="w-44" aria-label="التخصص">
            <SelectValue placeholder="كل التخصصات" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل التخصصات</SelectItem>
            {(query.data?.filters?.specializations ?? []).map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={rows}
        isLoading={query.isPending}
        error={queryFailure(query)}
        emptyState="لا يوجد معلمون مطابقون"
        pageSize={10}
        maxHeight={560}
        /* No `pagination` prop - see the students screen for the full story.
           In short: passing one switches `DataTable` to server mode, which does
           not slice, and this screen handed it the whole filtered list. Every
           teacher rendered on every page, the page buttons were inert, and
           sorting only ordered what was already on screen. */
        caption={({ total, to }) =>
          `عرض ${formatNumber(to)} من أصل ${formatNumber(total)} معلم`
        }
      />

      <CreateTeacherDialog open={creating} onOpenChange={setCreating} />

      <EditTeacherDialog
        teacherId={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف المعلم"
        description={`سيتم حذف ${confirm.target?.fullName ?? ""} (${confirm.target?.identifier ?? ""}) نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target && remove.mutate(confirm.target.teacherId, { onSuccess: confirm.dismiss })
        }
      />
    </div>
  );
}
