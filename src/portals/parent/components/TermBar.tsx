/**
 * The academic year and semester a screen's figures belong to.
 *
 * The guardian endpoints carry the pair on `filters`, and it is `null` wherever
 * the backend does not scope a response by term. The bar shows exactly what the
 * API reports and nothing when it reports nothing, rather than naming a term
 * the portal cannot actually filter by.
 */
export function TermBar({
  filters,
}: {
  filters?: { academicYear?: string | null; semester?: string | null } | null;
}) {
  const year = filters?.academicYear?.trim();
  const semester = filters?.semester?.trim();

  if (!year && !semester) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {semester ? (
        <span className="border-border rounded-xs border px-3 py-1.5 text-sm font-medium">
          {semester}
        </span>
      ) : null}
      {year ? (
        <span className="bg-brand-pink-50 text-brand-pink-700 rounded-xs px-3 py-1.5 text-sm font-medium tabular-nums">
          {year}
        </span>
      ) : null}
    </div>
  );
}
