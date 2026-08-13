import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StudentPageHeader } from "@/portals/student/components/StudentPageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useRemoveCardFromList,
  useRevisionLists,
} from "@/hooks/api/useStudent";

/**
 * A row's direction follows its headword, not the page.
 *
 * A list can hold Arabic or Latin vocabulary, and the frame for the English
 * list reads left-to-right. Deriving it per row keeps both correct on the same
 * route.
 */
function termDirection(term: string): "rtl" | "ltr" {
  return /[A-Za-z]/.test(term) ? "ltr" : "rtl";
}

/**
 * One shared element, so a second word cuts the first off rather than talking
 * over it.
 *
 * `play()` rejects on a dead URL and under the autoplay policy; the card's
 * pronunciation is not worth an unhandled rejection in the console, and there
 * is nothing useful to tell the student beyond the sound not arriving.
 */
let player: HTMLAudioElement | null = null;

function play(src: string) {
  if (!src) return;
  player ??= new Audio();
  player.pause();
  player.src = src;
  player.currentTime = 0;
  void player.play().catch(() => {});
}

/**
 * A saved word list (frame `2123:789`).
 *
 * The frame's rows read left-to-right - speaker, word, delete - because that
 * list holds English vocabulary. `termDirection` derives that from the headword
 * instead of pinning the whole screen to one frame's direction, so the Arabic
 * list on the same route mirrors correctly.
 */
export default function StudentWordListPage() {
  const { listId } = useParams();
  const [query, setQuery] = useState("");
  const [alphabetical, setAlphabetical] = useState(false);

  const lists = useRevisionLists();
  const removeFromList = useRemoveCardFromList();

  const list = lists.data?.lists.find(
    (item) => String(item.listId) === listId,
  );

  const words = useMemo(() => {
    const term = query.trim();
    const rows = (list?.cards ?? []).filter(
      (card) =>
        term === "" || card.word.includes(term) || card.meaning.includes(term),
    );
    /* Sorting a list the student already has needs no endpoint, so the control
       toggles between the order the API returned and A-Z on the headword.
       `localeCompare` with the Arabic collator so أ ب ت order correctly and a
       Latin list still sorts the way its own alphabet reads. */
    return alphabetical
      ? [...rows].sort((a, b) => a.word.localeCompare(b.word, "ar"))
      : rows;
  }, [list, query, alphabetical]);

  if (lists.isPending) {
    return (
      <div className="se-page flex flex-col gap-5">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mx-auto size-40 rounded-md" />
        <Skeleton className="h-40 rounded-md" />
      </div>
    );
  }

  if (!list) {
    return (
      <EmptyState
        className="se-page"
        message="لم يتم العثور على هذه القائمة"
        action={
          <Button asChild variant="outline">
            <Link to="/student/review">العودة للمراجعة</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="se-page flex flex-col gap-5">
      <StudentPageHeader
        title={list.name}
        backTo="/student/review"
        backLabel="العودة للمراجعة"
      />

      <div className="bg-surface-blue text-primary mx-auto grid size-40 place-items-center overflow-hidden rounded-md text-sm">
        {list.imageUrl ? (
          <img
            src={list.imageUrl}
            alt=""
            className="size-full object-cover"
          />
        ) : (
          list.name
        )}
      </div>

      <div className="flex items-center gap-3">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="بحث"
          aria-label={`ابحث في ${list.name}`}
          className="flex-1"
        />
        <Button
          variant="outline"
          className="shrink-0 gap-1"
          aria-pressed={alphabetical}
          onClick={() => setAlphabetical((on) => !on)}
        >
          <Icon name="sort" size={16} />
          تصنيف
        </Button>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {words.map((word) => (
          <li
            key={word.cardId}
            dir={termDirection(word.word)}
            className="border-border bg-card flex items-center gap-3 rounded-md border p-2.5"
          >
            <button
              type="button"
              title={
                word.audioUrl
                  ? `استماع إلى ${word.word}`
                  : "لا يوجد نطق لهذه الكلمة"
              }
              disabled={!word.audioUrl}
              onClick={() => play(word.audioUrl)}
              className="bg-surface-blue text-primary flex size-11 shrink-0 items-center justify-center rounded-sm transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-ring outline-none disabled:opacity-40"
            >
              <Icon name="audio" size={20} label={`استماع إلى ${word.word}`} />
            </button>

            <span className="min-w-0 flex-1 text-start">
              <span className="block truncate text-base font-semibold">
                {word.word}
              </span>
              <span className="text-muted-foreground block truncate text-sm">
                {word.meaning}
              </span>
            </span>

            <button
              type="button"
              /* The label says "from the list", so it removes it from this
                 list - it does not unsave the card everywhere, which is what
                 `/cards/{id}/save` would have done. */
              disabled={removeFromList.isPending}
              onClick={() =>
                removeFromList.mutate({
                  listId: list.listId,
                  cardId: word.cardId,
                })
              }
              className="text-destructive rounded-xs p-1 transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-ring outline-none"
            >
              <Icon
                name="delete"
                size={20}
                label={`حذف ${word.word} من القائمة`}
              />
            </button>
          </li>
        ))}

        {words.length === 0 ? (
          <li className="text-muted-foreground py-10 text-center text-sm sm:col-span-2">
            لا توجد كلمات في هذه القائمة
          </li>
        ) : null}
      </ul>
    </div>
  );
}
