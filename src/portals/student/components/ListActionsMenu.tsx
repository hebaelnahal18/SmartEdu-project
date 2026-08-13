import { useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuHint,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { REVISION_LIST_SUPPORT } from "@/services/student.service";
import type { RevisionList } from "@/api/types/student";
import kebabSrc from "@/assets/student/kebab.svg";

/**
 * The kebab on a word-list card (`2123:784`).
 *
 * The frame draws three dots and nothing else, so the control was left inert -
 * which reads to a student as a decoration on the card rather than as a control
 * with nothing to say. It now opens a real menu: keyboard-driven, dismissed on
 * Escape or an outside click, focus returned to the dots, and portalled out of
 * the card's absolutely positioned grid so it can be clipped by nothing and is
 * flipped rather than pushed off the edge of a 320px screen.
 *
 * **What the menu can actually do.** The entity behind the card is a revision
 * list - `GET /api/StudentRevision/lists`. The API exposes `POST /lists` to
 * create one, and `POST` / `DELETE /lists/{listId}/cards/{cardId}` to move a
 * card in or out of one. It exposes no `PUT`/`PATCH /lists/{listId}` and no
 * `DELETE /lists/{listId}` - neither in the checked-in spec nor in the one the
 * deployed API serves, which are identical on these paths.
 *
 * So "تعديل" and "حذف" are listed, because a student looking for them should
 * find out where they stand rather than press a dead control - but they are
 * listed disabled, with the reason on the item, instead of opening a form that
 * could never be saved or a confirmation that could never delete. What *is*
 * supported is editing a list's contents, and that is what the first item does.
 *
 * `REVISION_LIST_SUPPORT` in the service is the single switch: when those two
 * endpoints ship, an edit sheet and a `ConfirmDialog` hang off these items.
 */
const UNAVAILABLE = {
  rename: "تعديل بيانات القائمة غير متاح: لا يوفر الخادم نقطة نهاية له بعد.",
  remove: "حذف القائمة غير متاح: لا يوفر الخادم نقطة نهاية له بعد.",
  both: "تعديل القائمة وحذفها غير متاحين: لا يوفر الخادم نقاط النهاية اللازمة بعد.",
};

export function ListActionsMenu({
  list,
  className,
  style,
}: {
  list: Pick<RevisionList, "listId" | "name">;
  /** The caller owns the trigger's geometry; this component owns its behaviour. */
  className?: string;
  style?: React.CSSProperties;
}) {
  const navigate = useNavigate();

  const canRename = REVISION_LIST_SUPPORT.rename;
  const canRemove = REVISION_LIST_SUPPORT.remove;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        aria-label={`خيارات ${list.name}`}
        className={className}
        style={style}
      >
        {/* The frame's node is 2x20; the stroked art runs 4x22 around it. */}
        <img
          src={kebabSrc}
          alt=""
          className="select-none max-md:h-5 max-md:w-auto md:absolute md:top-[-5%] md:left-[-50%] md:h-[calc(var(--u)*22)] md:w-[calc(var(--u)*4)] md:max-w-none"
        />
      </DropdownMenuTrigger>

      <DropdownMenuContent>
        {/* Adding and removing this list's cards is the one kind of editing the
            API does support, and it lives on the list's own screen. */}
        <DropdownMenuItem
          onSelect={() => navigate(`/student/review/lists/${list.listId}`)}
        >
          فتح القائمة
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem disabled={!canRename}>تعديل</DropdownMenuItem>

        <DropdownMenuItem destructive disabled={!canRemove}>
          حذف
        </DropdownMenuItem>

        {canRename && canRemove ? null : (
          <DropdownMenuHint>
            {!canRename && !canRemove
              ? UNAVAILABLE.both
              : canRename
                ? UNAVAILABLE.remove
                : UNAVAILABLE.rename}
          </DropdownMenuHint>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
