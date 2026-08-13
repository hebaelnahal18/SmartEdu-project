import { useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/data/EmptyState";
import { useGuardianAnnouncements } from "@/hooks/api/useGuardian";
import { displayDate } from "@/lib/api-format";

/**
 * Announcement feed.
 *
 * Each card carries a coloured edge marking its category. That bar is the one
 * decorative element the design leans on here, so the category is also written
 * out in a labelled chip - the colour reinforces the grouping rather than being
 * the only thing that states it.
 *
 * Categories are keyed by the API's own `category` values; the Arabic label on
 * each card is its `categoryText`, so only the presentation lives here.
 */
const CATEGORY: Record<
  string,
  { label: string; icon: IconName; tone: PillTone; edge: string }
> = {
  Administrative: {
    label: "إدارية",
    icon: "settings",
    tone: "info",
    edge: "bg-brand-pink",
  },
  Academic: {
    label: "أكاديمية",
    icon: "lessons",
    tone: "violet",
    edge: "bg-brand-violet",
  },
  Events: {
    label: "فعاليات",
    icon: "schedule",
    tone: "success",
    edge: "bg-brand-teal",
  },
  Reminder: {
    label: "تذكير",
    icon: "notification",
    tone: "danger",
    edge: "bg-brand-pink-700",
  },
};

const FALLBACK = {
  label: "إعلان",
  icon: "notification" as IconName,
  tone: "neutral" as PillTone,
  edge: "bg-border",
};

const FILTERS = [
  { value: "all", label: "الكل" },
  { value: "Administrative", label: "إدارية" },
  { value: "Academic", label: "أكاديمية" },
  { value: "Events", label: "فعاليات" },
    { value: "Reminder", label: "تذكيرات" },
] as const;

export default function ParentAnnouncementsPage() {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const announcements = useGuardianAnnouncements();

  const items = useMemo(() => {
    const all = announcements.data?.announcements ?? [];
    const term = query.trim();
    return all.filter(
      (a) =>
        (filter === "all" || a.category === filter) &&
        (term === "" || a.title.includes(term) || a.content.includes(term)),
    );
  }, [announcements.data, filter, query]);

  return (
    <div className="border-border bg-card flex flex-col gap-5 rounded-md border p-5">
      <div className="relative w-full max-w-sm">
        <Icon
          name="search"
          size={18}
          className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
        />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث في الاعلانات..."
          className="pe-11"
          aria-label="ابحث في الاعلانات"
        />
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="تصفية الاعلانات"
      >
        {FILTERS.map((f) => {
          const isActive = filter === f.value;
          const meta = f.value === "all" ? null : CATEGORY[f.value];
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilter(f.value)}
              className={cn(
                "flex items-center gap-1.5 rounded-xs px-4 py-2 text-sm font-medium transition-colors",
                "focus-visible:ring-ring outline-none focus-visible:ring-2",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "border-border hover:bg-muted border",
              )}
            >
              {meta ? <Icon name={meta.icon} size={16} /> : null}
              {f.label}
            </button>
          );
        })}
      </div>

      <QueryBoundary
        query={announcements}
        fallback={
          <ul className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <li key={i}>
                <Skeleton className="h-28 rounded-sm" />
              </li>
            ))}
          </ul>
        }
      >
        {(data) =>
          items.length === 0 ? (
            /* "لا توجد اعلانات مطابقة" was shown for both cases: a feed with
               nothing in it read as though a filter were hiding something, and
               a parent could sit clearing filters that were not set. The two
               are told apart. */
            <EmptyState
              message={
                (data.announcements?.length ?? 0) === 0
                  ? "لا توجد اعلانات منشورة حتى الآن"
                  : "لا توجد اعلانات مطابقة لبحثك"
              }
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {items.map((item) => {
                const meta = CATEGORY[item.category] ?? FALLBACK;
                return (
                  <li
                    key={item.announcementId}
                    className="border-border relative flex flex-wrap items-start gap-4 overflow-hidden rounded-sm border p-4 ps-5"
                  >
                    <span
                      className={cn(
                        "absolute inset-y-0 start-0 w-1.5",
                        meta.edge,
                      )}
                      aria-hidden
                    />

                    <div className="order-2 min-w-64 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold">{item.title}</h3>
                        <TonePill tone={meta.tone}>
                          <Icon name={meta.icon} size={13} className="me-1" />
                          {item.categoryText || meta.label}
                        </TonePill>
                      </div>
                      <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
                        {item.content}
                      </p>
                    </div>

                    <div className="order-1 flex shrink-0 flex-col gap-2 text-sm">
                      {item.isImportant ? (
                        <TonePill tone="danger">
                          <Icon name="danger" size={13} className="me-1" />
                          هام
                        </TonePill>
                      ) : (
                        <TonePill tone={meta.tone}>
                          {item.categoryText || meta.label}
                        </TonePill>
                      )}
                      <span className="text-muted-foreground flex items-center gap-1.5">
                        <Icon name="schedule" size={14} />
                        {displayDate(item.createdAtText)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        }
      </QueryBoundary>
    </div>
  );
}
