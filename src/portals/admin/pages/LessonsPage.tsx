import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { QueryBoundary } from "@/components/data/QueryBoundary";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import { useAdminLessons, useDeleteLesson } from "@/hooks/api/useAdmin";
import type { AdminLessons } from "@/api/types/admin";
import { formatNumber } from "@/lib/format";

type LessonRow = AdminLessons["lessonCards"][number]["lessons"][number];

import { displayDate } from "@/lib/api-format";
import { cn } from "@/lib/utils";
import { TILE_TONE } from "@/components/data/tones";
import { EmptyState } from "@/components/data/EmptyState";

/** Card tints, cycled by position - the API sends no colour per subject. */
const TONES = ["violet", "teal", "yellow", "blue", "pink"] as const;

/**
 * Lesson catalogue: a card grid rather than a table, because each row in the
 * design carries artwork and would not survive being flattened into columns.
 *
 * The API groups lessons by subject (`lessonCards`), which is exactly the card
 * the frame draws - one per subject, with its teacher, its student count and
 * its lesson count.
 *
 * Two deliberate departures from the frame, both flagged in the handover:
 *
 * 1. The file draws three buttons per card all labelled "عرض" in three colours.
 *    Three identical labels cannot be told apart by a user or a screen reader,
 *    so this renders one titled action per card.
 * 2. Card artwork falls back to a tinted placeholder when the API sends no
 *    `imageUrl`. The slot and its aspect ratio are final either way.
 */
export default function LessonsPage() {
  const [search, setSearch] = useState("");
  const query = useAdminLessons();
  const remove = useDeleteLesson();
  const confirm = useConfirmDelete<LessonRow>();
  /** Which subject card is expanded, if any. */
  const [open, setOpen] = useState<number | null>(null);

  const cards = useMemo(() => {
    const all = query.data?.lessonCards ?? [];
    const term = search.trim();
    return term === ""
      ? all
      : all.filter(
          (c) =>
            c.subjectName.includes(term) ||
            c.teacherName.includes(term) ||
            c.lessons.some((l) => l.title.includes(term)),
        );
  }, [query.data, search]);

  return (
    <div className="flex flex-col gap-5">
      {/* The "اضافة درس" button that opened this row had no handler and this
          portal has no lesson-authoring form behind it. */}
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
            placeholder="بحث عن الدرس..."
            className="pe-12"
            aria-label="بحث عن الدرس"
          />
        </div>
      </div>

      <QueryBoundary
        query={query}
        fallback={
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <li key={i}>
                <Skeleton className="h-40 rounded-md" />
              </li>
            ))}
          </ul>
        }
      >
        {(data) => (
          <>
            {cards.length === 0 ? (
              <EmptyState message="لا توجد دروس مطابقة" />
            ) : (
              <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map((card, i) => (
                  <li
                    key={card.subjectId}
                    className="border-border bg-card flex flex-col gap-4 rounded-md border p-4"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={cn(
                          "flex aspect-[4/3] w-28 shrink-0 items-center justify-center overflow-hidden rounded-sm",
                          TILE_TONE[TONES[i % TONES.length]],
                        )}
                        aria-hidden
                      >
                        {card.imageUrl ? (
                          <img
                            src={card.imageUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          <Icon name="lessons" size={28} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {/* `h2`, not `h3`. These subject cards sit directly
                            under the page's `h1` with nothing between, so an
                            `h3` skipped a level and left a screen reader
                            hunting for the missing `h2`. Every other admin
                            screen titles its sections at this level through
                            `PanelCard`; the visual size is set by the classes,
                            not the tag, so nothing moves. */}
                        <h2 className="truncate text-base font-semibold">
                          {card.subjectName}
                        </h2>
                        <p className="text-muted-foreground mt-1 truncate text-sm">
                          {card.teacherName}
                        </p>
                        <p className="text-muted-foreground mt-1 text-sm tabular-nums">
                          {`${formatNumber(card.studentsCount)} طالب · ${formatNumber(card.lessonsCount)} درس`}
                        </p>
                      </div>
                    </div>

                    {/* The card already carries its own lessons, so opening it
                        reveals them rather than routing to a screen that does
                        not exist. Each row is where a lesson is deleted. */}
                    {open === card.subjectId ? (
                      <ul className="flex flex-col gap-2">
                        {card.lessons.length === 0 ? (
                          <li className="text-muted-foreground py-4 text-center text-sm">
                            لا توجد دروس في هذه المادة
                          </li>
                        ) : (
                          card.lessons.map((lesson) => (
                            <li
                              key={lesson.lessonId}
                              className="border-border flex items-center gap-2 rounded-sm border p-2"
                            >
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                className="text-destructive shrink-0"
                                disabled={remove.isPending}
                                onClick={() => confirm.ask(lesson)}
                                aria-label={`حذف ${lesson.title}`}
                              >
                                <Icon name="delete" />
                              </Button>
                              <div className="min-w-0 flex-1 text-start">
                                <p className="truncate text-sm font-medium">
                                  {lesson.title}
                                </p>
                                <p className="text-muted-foreground text-xs">
                                  {displayDate(lesson.createdAtText)}
                                </p>
                              </div>
                            </li>
                          ))
                        )}
                      </ul>
                    ) : null}

                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-auto w-full"
                      aria-expanded={open === card.subjectId}
                      onClick={() =>
                        setOpen((current) =>
                          current === card.subjectId ? null : card.subjectId,
                        )
                      }
                    >
                      {open === card.subjectId
                        ? "إخفاء الدروس"
                        : `عرض دروس ${card.subjectName}`}
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-muted-foreground text-sm">
              {`عرض ${formatNumber(cards.length)} من أصل ${formatNumber(data.summary?.totalSubjects ?? 0)} مادة · ${formatNumber(data.summary?.totalLessons ?? 0)} درس`}
            </p>
          </>
        )}
      </QueryBoundary>

      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title="حذف الدرس"
        description={`سيتم حذف «${confirm.target?.title ?? ""}» ومحتواه نهائيًا. لا يمكن التراجع عن هذا الإجراء.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target && remove.mutate(confirm.target.lessonId, { onSuccess: confirm.dismiss })
        }
      />
    </div>
  );
}
