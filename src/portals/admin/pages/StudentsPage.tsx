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
import { useAdminStudents, useDeleteStudent } from "@/hooks/api/useAdmin";
import { CreateStudentDialog } from "@/portals/admin/components/CreateStudentDialog";
import { EditStudentDialog } from "@/portals/admin/components/EditStudentDialog";
import { riskTone } from "@/portals/admin/status-tone";
import { queryFailure } from "@/lib/query-failure";
import { formatNumber } from "@/lib/format";
import { statusLabel, lastLoginLabel } from "@/lib/api-format";
import type { AdminStudents } from "@/api/types/admin";

type StudentRow = AdminStudents["students"][number];

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [klass, setKlass] = useState("all");
  const [risk, setRisk] = useState("all");
  const [creating, setCreating] = useState(false);
  /** The row being edited, or null. */
  const [editing, setEditing] = useState<number | null>(null);

  const query = useAdminStudents();
  const remove = useDeleteStudent();
  const confirm = useConfirmDelete<StudentRow>();

  const rows = useMemo(() => {
    const all = query.data?.students ?? [];
    const term = search.trim();
    return all.filter(
      (s) =>
        (klass === "all" || String(s.schoolClassId) === klass) &&
        (risk === "all" || s.riskStatus === risk) &&
        (term === "" ||
          s.fullName.includes(term) ||
          s.studentNumber.includes(term)),
    );
  }, [query.data, search, klass, risk]);

  const columns = useMemo<ColumnDef<StudentRow, unknown>[]>(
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
      { accessorKey: "studentNumber", header: "رقم الطالب" },
      { accessorKey: "gradeLevel", header: "الصف" },
      { accessorKey: "className", header: "الشعبة" },
      { accessorKey: "phoneNumber", header: "رقم الهاتف" },
      {
        id: "risk",
        header: "مؤشر الخطر",
        enableSorting: false,
        cell: ({ row }) => (
          <StatusBadge tone={riskTone(row.original.riskStatus)}>
            {statusLabel(row.original.riskStatus, row.original.riskStatusText)}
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
        /* The "عرض" button that sat beside these is still gone: this portal has
           no student detail screen to give it one. "تعديل" now opens
           `PUT /api/Students/{id}`. */
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setEditing(row.original.studentId)}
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
      {/* This button was removed once, when it had no handler and the portal
          had no creation form to give it one. `POST /api/Students` is now
          wired, so it is back and it works. */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button onClick={() => setCreating(true)}>
          <Icon name="add" size={18} />
          إضافة طالب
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
            placeholder="ابحث عن طالب"
            aria-label="ابحث عن طالب"
            className="pe-12"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="اجمالي الطلاب"
          value={summary?.totalStudents ?? 0}
          unit="طالب/طالبة"
          icon="students"
          tone="violet"
        />
        <StatCard
          label="الطلاب النشطون"
          value={summary?.activeStudents ?? 0}
          unit="نشط"
          icon="students"
          tone="teal"
        />
        <StatCard
          label="يحتاجون متابعة"
          value={summary?.needsMonitoringStudents ?? 0}
          unit="طالب/طالبة"
          icon="students"
          tone="yellow"
        />
        <StatCard
          label="معرضون للخطر"
          value={summary?.atRiskStudents ?? 0}
          unit="طالب/طالبة"
          icon="students"
          tone="blue"
        />
      </div>

      {/* Both menus are built from the API's own `filters` block, so neither
          can offer a class or a risk band the data does not contain. */}
      <div className="flex flex-wrap gap-3">
        <Select value={klass} onValueChange={setKlass}>
          <SelectTrigger className="w-44" aria-label="الصف">
            <SelectValue placeholder="كل الصفوف" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الصفوف</SelectItem>
            {(query.data?.filters?.classes ?? []).map((c) => (
              <SelectItem key={c.schoolClassId} value={String(c.schoolClassId)}>
                {c.className}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={risk} onValueChange={setRisk}>
          <SelectTrigger className="w-44" aria-label="مؤشر الخطر">
            <SelectValue placeholder="كل الحالات" />
          </SelectTrigger>
          <SelectContent>
            {/* The API's own list opens with `{value:"All"}`. Rendering it
                next to this "all" gave the menu two indistinguishable
                everything-options, and picking the API's one filtered on the
                literal string "All" - which matches no student, so the table
                went empty. Its own entry is dropped. */}
            <SelectItem value="all">كل الحالات</SelectItem>
            {(query.data?.filters?.riskStatuses ?? [])
              .filter((r) => r.value.toLowerCase() !== "all")
              .map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.text}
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
        /* No `enableSelection`: the checkbox column was live but nothing
           consumed the selection - there is no bulk action on this screen, so
           every row could be ticked to no effect. */
        emptyState="لا يوجد طلاب مطابقون"
        pageSize={10}
        maxHeight={560}
        /* No `pagination` prop. Passing one puts `DataTable` into server mode,
           where it does not slice because the caller is expected to have
           sliced the page already. This screen hands over the full filtered
           list, so the table owns pagination: it slices, sorts across the whole
           set, and resets to page one when a filter changes the data. */
        caption={({ total, to }) =>
          `عرض ${formatNumber(to)} من أصل ${formatNumber(total)} طالب`
        }
      />

      <CreateStudentDialog open={creating} onOpenChange={setCreating} />

      <EditStudentDialog
        studentId={editing}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف الطالب"
        description={`سيتم حذف ${confirm.target?.fullName ?? ""} (${confirm.target?.studentNumber ?? ""}) نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target && remove.mutate(confirm.target.studentId, { onSuccess: confirm.dismiss })
        }
      />
    </div>
  );
}
