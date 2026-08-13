import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { PageIntro } from "@/portals/teacher/components/PageIntro";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/data/EmptyState";
import { useTeacherAnnouncements } from "@/hooks/api/useTeacher";

/**
 * Teacher announcement feed.
 *
 * Cards take a full coloured border by category here, where the parent portal
 * uses an edge bar - two different treatments in the file, kept distinct rather
 * than unified, since each belongs to its own portal's visual language.
 *
 * The colour never carries meaning alone: every card also names its category in
 * a labelled pill, and urgent items say "عاجل" rather than relying on red.
 *
 * The filters mirror the counts `/api/TeacherDashboard/announcements` reports
 * in its `summary`, which is the only place the API enumerates the categories.
 * The Arabic label on each card is the API's own `categoryText`.
 */
const CATEGORY_STYLE: Record<string, { border: string; pill: PillTone }> = {
  Academic: { border: "border-brand-violet", pill: "violet" },
  Administrative: { border: "border-brand-blue", pill: "info" },
  Events: { border: "border-success", pill: "success" },
  Important: { border: "border-destructive", pill: "danger" },
};

const FALLBACK_CATEGORY = {
  border: "border-border",
  pill: "neutral" as PillTone,
};

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "Academic", label: "أكاديمي" },
  { value: "Administrative", label: "إداري" },
  { value: "Events", label: "فعاليات" },
] as const;

export default function TeacherAnnouncementsPage() {
  const [filter, setFilter] = useState("all");
  const query = useTeacherAnnouncements();

  const items = useMemo(() => {
    const all = query.data?.announcements ?? [];
    return filter === "all" ? all : all.filter((a) => a.category === filter);
  }, [query.data, filter]);

  return (
    <div className="flex flex-col gap-5">
      <PageIntro crumb="الاعلانات" />

      <h2 className="text-xl font-semibold">الاعلانات</h2>

      <section className="border-border bg-card flex flex-col gap-4 rounded-md border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="تصفية الإعلانات"
          >
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={cn(
                  "rounded-xs px-4 py-2 text-sm font-medium transition-colors",
                  "focus-visible:ring-ring outline-none focus-visible:ring-2",
                  filter === f.value
                    ? "bg-primary text-primary-foreground"
                    : "border-border hover:bg-muted border",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <h3 className="text-base font-semibold">الإعلانات الأخيرة</h3>
        </div>

        <QueryBoundary
          query={query}
          fallback={
            <div className="flex flex-col gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-40 rounded-md" />
              ))}
            </div>
          }
        >
          {() =>
            items.length === 0 ? (
              <EmptyState
                message={
                  filter === "all"
                    ? "لا توجد إعلانات بعد"
                    : "لا توجد إعلانات في هذه الفئة"
                }
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {items.map((item) => {
                  const style =
                    CATEGORY_STYLE[item.category] ?? FALLBACK_CATEGORY;
                  return (
                    <li
                      key={item.announcementId}
                      className={cn("rounded-md border-2 p-4", style.border)}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {item.isImportant ? (
                            <TonePill tone="danger">عاجل</TonePill>
                          ) : null}
                          <span className="text-muted-foreground text-xs">
                            {item.createdAtText}
                          </span>
                        </div>
                        <TonePill tone={style.pill}>
                          {item.categoryText}
                        </TonePill>
                      </div>

                      <h4 className="mt-2 text-start text-base font-bold">
                        {item.title}
                      </h4>
                      <p className="text-muted-foreground mt-1 text-start text-sm leading-relaxed">
                        {item.content}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        {/* There is no announcement-detail endpoint - the
                            teacher route is read-only and the card above
                            already renders the full title and body, so there
                            is nothing further to open. Inert rather than a
                            link that goes nowhere. */}
                        <button
                          type="button"
                          disabled
                          title="لا توجد تفاصيل إضافية لهذا الإعلان"
                          className="text-primary flex items-center gap-1 text-sm font-medium hover:underline disabled:no-underline disabled:opacity-60"
                        >
                          {/* The chevron trails the label and aims forward, so
                              it reads `عرض التفاصيل ←` in Arabic. */}
                          {"عرض التفاصيل"}
                          <Icon name="chevronEnd" size={14} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )
          }
        </QueryBoundary>
      </section>
    </div>
  );
}
