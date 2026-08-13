import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { StudentStage } from "@/portals/student/components/StudentStage";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { Skeleton } from "@/components/ui/skeleton";
import {
  LessonCard,
  type LessonCardData,
} from "@/portals/student/components/LessonCard";
import {
  CreateListSheet,
  SaveToListSheet,
} from "@/portals/student/components/SaveToListSheet";
import { useRevisionCards, useToggleSavedCard } from "@/hooks/api/useStudent";
import type { RevisionCard } from "@/api/types/student";
import cardPeach from "@/assets/student/card-peach.webp";

/**
 * The vocabulary deck (`1913:1119`, `1913:1138`, `2057:916`, `2054:788`,
 * `1913:1155`).
 *
 * Five frames, one screen. What differs between them is the picture treatment -
 * one fills with no border, three fill inside a 3px `#1684ff` border, and two
 * letterbox - not the data. The words come from `/api/StudentRevision/cards`,
 * which reports a word, its meaning, a picture and an audio clip but says
 * nothing about how to frame the picture, so the frames' treatments cycle by
 * position exactly as the lesson thumbnails and subject accents elsewhere do.
 */
const TREATMENTS: Pick<LessonCardData, "fit" | "bordered">[] = [
  { fit: "cover" },
  { fit: "contain", bordered: true },
  { fit: "cover", bordered: true },
  { fit: "contain", bordered: true },
];

export function ReviewFlow() {
  /* `?subjectId=` narrows the deck to one course - the endpoint takes that
     filter itself, so a course's own cards come back from the server rather
     than being sieved out of everyone's here. Absent, the deck is the whole
     account's, which is what the review tab opens. */
  const [params] = useSearchParams();
  const raw = Number(params.get("subjectId"));
  const subjectId = Number.isFinite(raw) && raw > 0 ? raw : undefined;

  const cards = useRevisionCards(subjectId);

  if (cards.isPending) {
    return (
      <StudentStage>
        <div className="flex flex-col gap-4 p-6">
          <Skeleton className="h-[280px] rounded-md" />
          <Skeleton className="h-[180px] rounded-md" />
        </div>
      </StudentStage>
    );
  }

  const failure = queryFailure(cards);
  if (failure) {
    return (
      <StudentStage>
        <ErrorState message={failure.message} />
      </StudentStage>
    );
  }

  if ((cards.data?.cards.length ?? 0) === 0) {
    return (
      <StudentStage>
        <EmptyState
          message={
            subjectId
              ? "لا توجد بطاقات مراجعة في هذه المادة"
              : "لا توجد بطاقات مراجعة بعد"
          }
        />
      </StudentStage>
    );
  }

  /* Leaving the deck returns to where it was opened from, so a student who
     came in from a course lands back in that course rather than at the top of
     the review tab. */
  return (
    <Deck
      cards={cards.data?.cards ?? []}
      exitTo={
        subjectId ? `/student/review/courses/${subjectId}` : "/student/review"
      }
    />
  );
}

function Deck({ cards, exitTo }: { cards: RevisionCard[]; exitTo: string }) {
  const navigate = useNavigate();
  const toggleSaved = useToggleSavedCard();
  const [index, setIndex] = useState(0);
  /** `null`, the save sheet (`2429:2177`) or the create sheet (`1913:1182`). */
  const [sheet, setSheet] = useState<"save" | "create" | null>(null);
  const bookmarkRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const source = cards[Math.min(index, cards.length - 1)];
  const treatment = TREATMENTS[index % TREATMENTS.length];

  const card: LessonCardData = {
    ...treatment,
    // A card with no picture of its own still has to fill the 1124x372 box, so
    // it falls back to the frame's own artwork rather than leaving a void.
    image: source.imageUrl || cardPeach,
    /* The API sends the word as one string. The frames colour the elongated
       letter, but nothing in the payload says which letter that is, so the word
       is set in one run rather than guessing at a split. */
    word: [{ text: source.word }],
    caption: source.meaning,
    action: "التالي",
    saved: source.isSaved,
  };

  /* Leaving the deck stops the audio. Without this a clip started on the last
     card keeps playing over whatever screen the student went to next, with no
     control anywhere to stop it. */
  useEffect(
    () => () => {
      audioRef.current?.pause();
      audioRef.current = null;
    },
    [],
  );

  /**
   * The two discs on the panel play the card's own clip, the second at half
   * speed - which is what the snail glyph means. A card with no audio leaves
   * both inert rather than throwing.
   */
  const play = (rate: "normal" | "slow") => {
    if (!source.audioUrl) return;
    audioRef.current?.pause();
    const audio = new Audio(source.audioUrl);
    audio.playbackRate = rate === "slow" ? 0.5 : 1;
    audioRef.current = audio;
    void audio.play().catch(() => {
      // Autoplay policy and an unreachable clip both land here, and neither is
      // worth interrupting the deck for.
    });
  };

  return (
    <LessonCard
      card={card}
      saveRef={bookmarkRef}
      onClose={() => navigate(exitTo)}
      onPlay={play}
      onSave={() => {
        /* The bookmark is the saved state itself; the sheet over it is where
           the card goes into a *list*. Unsaving just clears the flag - there is
           nothing to file the card into. */
        toggleSaved.mutate({ cardId: source.cardId, saved: source.isSaved });
        if (!source.isSaved) setSheet("save");
      }}
      onNext={() => {
        if (index + 1 < cards.length) setIndex(index + 1);
        else navigate(exitTo);
      }}
    >
      <p className="sr-only" aria-live="polite">
        {`الكلمة ${index + 1} من ${cards.length}`}
      </p>

      <SaveToListSheet
        cardId={source.cardId}
        open={sheet === "save"}
        onOpenChange={(open) => setSheet(open ? "save" : null)}
        onCreateNew={() => setSheet("create")}
        returnFocusTo={bookmarkRef}
      />

      <CreateListSheet
        open={sheet === "create"}
        onOpenChange={(open) => setSheet(open ? "create" : null)}
        onSave={() => setSheet("save")}
        returnFocusTo={bookmarkRef}
      />
    </LessonCard>
  );
}
