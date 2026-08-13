import { useMemo, useState } from "react";
import { useEntered } from "@/components/motion/useEntered";
import {
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Icon } from "@/components/icons";
import { Checkbox } from "@/components/ui/checkbox";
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

/* The row models are factories with no per-table state, so they are built once
   here rather than on every render of every table on the screen. */
const CORE_ROW_MODEL = getCoreRowModel();
const SORTED_ROW_MODEL = getSortedRowModel();
const PAGINATION_ROW_MODEL = getPaginationRowModel();

/**
 * The table used across the admin, teacher and parent portals.
 *
 * Headless TanStack underneath, so sorting/selection/pagination logic is not
 * reimplemented per screen. Direction is handled by the document, not by this
 * component: cells align to `text-start`, so the column order reverses in RTL
 * without any mirrored stylesheet.
 *
 * Long tables get a horizontal scroll container of their own rather than
 * letting the page scroll sideways.
 */
export interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  /** Adds the leading checkbox column. */
  enableSelection?: boolean;
  pageSize?: number;
  isLoading?: boolean;
  /**
   * The failure that stopped the rows arriving.
   *
   * Without it a failed request renders as an empty table, which reads as "no
   * students" rather than "the request failed" - the two need to look
   * different.
   */
  error?: { message: string } | null;
  /** Shown when there are no rows and nothing is loading. */
  emptyState?: React.ReactNode;
  /** Renders under the table, e.g. "عرض 10 من أصل 1,045 طالب". */
  caption?: (info: { total: number; from: number; to: number }) => string;
  /**
   * Caps the table's own height and makes it the scroll container, which is
   * what allows the header to stick.
   *
   * Without it the wrapper only scrolls horizontally - and because a container
   * with `overflow-x: auto` computes `overflow-y` to `auto` as well, it becomes
   * a nested scroll context that a sticky header would pin to uselessly. So
   * sticky is applied only when this is set, rather than left in as CSS that
   * silently does nothing.
   */
  maxHeight?: number | string;
  /**
   * Switches the table to server-driven paging: `data` is treated as the
   * current page only, and the caller owns page state. Without it the table
   * paginates the array it was handed.
   */
  pagination?: {
    pageIndex: number;
    total: number;
    onPageChange: (pageIndex: number) => void;
  };
}

export function DataTable<TData>({
  columns,
  data,
  enableSelection = false,
  pageSize = 10,
  isLoading = false,
  error,
  emptyState,
  caption,
  maxHeight,
  pagination,
}: DataTableProps<TData>) {

  const server = pagination !== undefined;
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

  const allColumns = useMemo<ColumnDef<TData, unknown>[]>(() => {
    if (!enableSelection) return columns;
    const selectColumn: ColumnDef<TData, unknown> = {
      id: "__select",
      enableSorting: false,
      size: 48,
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) =>
            table.toggleAllPageRowsSelected(Boolean(value))
          }
          aria-label="تحديد كل الصفوف"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
          aria-label="تحديد الصف"
        />
      ),
    };
    return [selectColumn, ...columns];
  }, [columns, enableSelection]);

  /**
   * React Compiler skips this component.
   *
   * `useReactTable` returns an object of functions that cannot be memoized
   * without going stale, so the compiler declines to compile the component
   * rather than risk it - that is the `react-hooks/incompatible-library`
   * warning on this line, and it is expected rather than a defect. The table
   * keeps the memoization it has always had: `allColumns` above, and the row
   * models hoisted to module scope so they are not rebuilt every render.
   */
  const table = useReactTable({
    data,
    columns: allColumns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: CORE_ROW_MODEL,
    getSortedRowModel: SORTED_ROW_MODEL,
    // In server mode the caller has already sliced the page, so the table must
    // not slice it again.
    ...(server ? {} : { getPaginationRowModel: PAGINATION_ROW_MODEL }),
    initialState: { pagination: { pageSize } },
  });

  const rows = table.getRowModel().rows;
  const pageIndex = server
    ? pagination.pageIndex
    : table.getState().pagination.pageIndex;
  const total = server ? pagination.total : data.length;
  const pageCount = server ? Math.ceil(total / pageSize) : table.getPageCount();
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pageSize);

  return (
    <div className="flex flex-col gap-4">
      <div className="border-border overflow-hidden rounded-md border">
        <Table
          containerStyle={
            maxHeight ? { maxHeight, overflowY: "auto" } : undefined
          }
        >
          <TableHeader
            className={cn("bg-muted", maxHeight && "sticky top-0 z-10")}
          >
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id} className="hover:bg-transparent">
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <TableHead
                        key={header.id}
                        className="text-foreground h-14 text-start text-sm font-semibold"
                        aria-sort={
                          sorted === "asc"
                            ? "ascending"
                            : sorted === "desc"
                              ? "descending"
                              : undefined
                        }
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className="hover:text-primary flex items-center gap-1.5 transition-colors"
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            <Icon
                              name="arrowDown"
                              size={14}
                              className={cn(
                                "transition-transform",
                                sorted === "asc" && "rotate-180",
                                !sorted && "opacity-40",
                              )}
                            />
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>

            <SwapBody swapKey={`${pageIndex}|${total}`}>
              {/* Failure is checked before loading: a query whose retry React
                  Query has paused still reports `isPending`, and the skeleton
                  would otherwise sit there for good. */}
              {error ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={allColumns.length}
                    className="h-40 text-center"
                  >
                    <span role="alert" className="text-destructive">
                      {error.message}
                    </span>
                  </TableCell>
                </TableRow>
              ) : isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {allColumns.map((_col, j) => (
                      <TableCell key={j} className="h-16">
                        <div className="bg-muted h-4 w-24 animate-pulse rounded-xs" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={allColumns.length}
                    className="text-muted-foreground h-40 text-center"
                  >
                    {emptyState ?? "لا توجد بيانات لعرضها"}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() ? "selected" : undefined}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="h-16 text-start">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
          </SwapBody>
        </Table>
      </div>

      {pageCount > 1 || caption ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted-foreground text-sm">
            {caption
              ? caption({ total, from, to })
              : `عرض ${formatNumber(from, "arabic")}-${formatNumber(to, "arabic")} من أصل ${formatNumber(total, "arabic")}`}
          </p>
          <Pagination
            pageIndex={pageIndex}
            pageCount={pageCount}
            onChange={(i) =>
              server ? pagination.onPageChange(i) : table.setPageIndex(i)
            }
          />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Numbered pager. Chevrons use the logical icon names, so "previous" points at
 * the inline-start edge - to the right in Arabic - without a direction check.
 */
function Pagination({
  pageIndex,
  pageCount,
  onChange,
}: {
  pageIndex: number;
  pageCount: number;
  onChange: (index: number) => void;
}) {

  if (pageCount <= 1) return null;

  const pages = pageWindow(pageIndex, pageCount);

  return (
    <nav aria-label="ترقيم الصفحات" className="flex items-center gap-1">
      <PagerButton
        disabled={pageIndex === 0}
        onClick={() => onChange(pageIndex - 1)}
        label="السابق"
      >
        <Icon name="chevronStart" size={16} />
      </PagerButton>

      {pages.map((page, i) =>
        page === null ? (
          <span
            key={`gap-${i}`}
            className="text-muted-foreground px-1"
            aria-hidden
          >
            …
          </span>
        ) : (
          <button
            key={page}
            type="button"
            onClick={() => onChange(page)}
            aria-current={page === pageIndex ? "page" : undefined}
            className={cn(
              "size-9 rounded-xs text-sm font-medium tabular-nums transition-colors",
              page === pageIndex
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted",
            )}
          >
            {formatNumber(page + 1, "arabic")}
          </button>
        ),
      )}

      <PagerButton
        disabled={pageIndex >= pageCount - 1}
        onClick={() => onChange(pageIndex + 1)}
        label="التالي"
      >
        <Icon name="chevronEnd" size={16} />
      </PagerButton>
    </nav>
  );
}

function PagerButton({
  disabled,
  onClick,
  label,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="hover:bg-muted flex h-9 items-center gap-1 rounded-xs px-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-40"
    >
      {children}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

/** Windowed page list: first, last, and a run around the current page. */
function pageWindow(current: number, count: number): (number | null)[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i);

  const pages = new Set<number>([0, count - 1, current]);
  for (let d = 1; d <= 1; d++) {
    if (current - d >= 0) pages.add(current - d);
    if (current + d < count) pages.add(current + d);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | null)[] = [];
  let prev = -1;
  for (const p of sorted) {
    if (prev !== -1 && p - prev > 1) out.push(null);
    out.push(p);
    prev = p;
  }
  return out;
}

/**
 * The table body, faded through a page or filter change.
 *
 * Keyed on the page index and the active filter - the two things that replace
 * the row set. A React Query refetch that returns the same page does not
 * change the key, so the table does not flicker every time it revalidates.
 *
 * One fade on the body, never one per row: a fifty-row page would otherwise
 * run fifty animations for a single click on `next`.
 */
function SwapBody({
  swapKey,
  children,
}: {
  swapKey: string;
  children: React.ReactNode;
}) {
  return <SwapBodyInner key={swapKey}>{children}</SwapBodyInner>;
}

function SwapBodyInner({ children }: { children: React.ReactNode }) {
  const entered = useEntered();

  return (
    <TableBody
      data-entered={entered ? "true" : "false"}
      className="se-swap"
    >
      {children}
    </TableBody>
  );
}
