import { useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  useAddCardToList,
  useCreateRevisionList,
  useRevisionLists,
} from "@/hooks/api/useStudent";
import { u } from "@/portals/student/unit";
import plusSrc from "@/assets/student/plus-button.svg";
import sheetCloseSrc from "@/assets/student/sheet-close.svg";

/**
 * Saving a word to a list (`2429:2177`) and creating a list (`1913:1182`).
 *
 * Both are bottom sheets over the vocabulary card: `#c5daff` on a 40 radius at
 * the top corners only, the full 1440 wide, under a pale
 * `rgba(234,234,234,0.4)` wash rather than the usual dark scrim.
 *
 * The save sheet is 348 tall and the create sheet 553, and nothing in either is
 * on a grid - every offset below is the frame's own absolute x and y.
 *
 * `se-stage` rides on the panel so the artboard unit follows the sheet out of
 * the page's stage, with the padding kept off that element: container query
 * units resolve against a container's content box, so padding there would
 * silently shrink the unit.
 */
const SCRIM = "bg-[rgba(234,234,234,0.4)]";
/* `se-scale`, not `se-stage`: the stage also carries `position: relative`,
   which beats the `fixed` placement utility and drops the sheet into the
   document flow below the page instead of over it. */
const SHEET = "se-scale rounded-none border-0 bg-transparent p-0 shadow-none";

function SheetPanel({
  height,
  children,
}: {
  height: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className="relative w-full bg-[#c5daff]"
      style={{
        height: u(height),
        borderTopLeftRadius: u(40),
        borderTopRightRadius: u(40),
      }}
    >
      {children}
    </div>
  );
}

/** A positioned run of text: these frames place text by box, not by flow. */
function Run({
  left,
  top,
  width,
  size = 30,
  color = "#000000",
  children,
}: {
  left: number;
  top: number;
  width: number;
  size?: number;
  color?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      className="absolute text-center whitespace-nowrap"
      style={{
        left: u(left),
        top: u(top),
        width: u(width),
        fontSize: u(size),
        lineHeight: u(71.718),
        color,
      }}
    >
      {children}
    </p>
  );
}

/** The 1390.5 x 1 `#555353` rule both sheets draw under their title. */
function SheetRule({ top }: { top: number }) {
  return (
    <div
      aria-hidden
      className="absolute bg-[#555353]"
      style={{ left: u(25), top: u(top), width: u(1390.5), height: "1px" }}
    />
  );
}

export function SaveToListSheet({
  cardId,
  open,
  onOpenChange,
  onCreateNew,
  returnFocusTo,
}: {
  /** The card this sheet files. */
  cardId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateNew?: () => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const lists = useRevisionLists();
  const addToList = useAddCardToList();
  const [query, setQuery] = useState("");

  const term = query.trim();
  const matches = (lists.data?.lists ?? []).filter(
    (list) => term === "" || list.name.includes(term),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        placement="sheet"
        showClose={false}
        returnFocusTo={returnFocusTo}
        overlayClassName={SCRIM}
        className={SHEET}
      >
        <SheetPanel height={348}>
          <DialogTitle asChild>
            <Run left={1048} top={720 - 676} width={292} size={33.1}>
              إضافة كلمة إلى القائمة
            </Run>
          </DialogTitle>

          <SheetRule top={798 - 676} />

          <button
            type="button"
            onClick={onCreateNew}
            className="focus-visible:ring-ring absolute rounded-xs text-center whitespace-nowrap text-[#1684ff] outline-none focus-visible:ring-2"
            style={{
              left: u(102),
              top: u(827 - 676),
              width: u(129),
              height: u(72),
              fontSize: u(30),
              lineHeight: u(71.718),
            }}
          >
            إنشاء جديد
          </button>

          {/* The frame draws this box empty. It is the real search field: the
              sheet exists to put the card into one of the student's lists, and
              a box that cannot be typed into would make that impossible. */}
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="قوائم البحث"
            aria-label="ابحث في القوائم"
            className="focus-visible:ring-ring absolute bg-white text-center outline-none focus-visible:ring-2"
            style={{
              left: u(275),
              top: u(828 - 676),
              width: u(1064),
              height: u(69),
              border: `${u(2)} solid #737373`,
              borderRadius: u(10),
              fontSize: u(30),
            }}
          />

          {/* Results run under the field in the sheet's remaining height. */}
          <div
            className="absolute flex items-center gap-3 overflow-x-auto"
            style={{
              left: u(102),
              top: u(910 - 676),
              width: u(1237),
              height: u(80),
            }}
          >
            {lists.isPending ? (
              <Run left={0} top={0} width={300} size={24} color="#555353">
                جارٍ تحميل القوائم…
              </Run>
            ) : matches.length === 0 ? (
              <Run left={0} top={0} width={500} size={24} color="#555353">
                {term ? "لا توجد قائمة بهذا الاسم" : "لا توجد قوائم بعد"}
              </Run>
            ) : (
              matches.map((list) => (
                <button
                  key={list.listId}
                  type="button"
                  disabled={addToList.isPending}
                  onClick={() =>
                    addToList.mutate(
                      { listId: list.listId, cardId },
                      { onSuccess: () => onOpenChange(false) },
                    )
                  }
                  className="focus-visible:ring-ring shrink-0 bg-white whitespace-nowrap outline-none focus-visible:ring-2 disabled:opacity-50"
                  style={{
                    height: u(64),
                    paddingInline: u(28),
                    border: `${u(2)} solid #1684ff`,
                    borderRadius: u(10),
                    fontSize: u(26),
                    color: "#1684ff",
                  }}
                >
                  {list.name}
                </button>
              ))
            )}
          </div>
        </SheetPanel>
      </DialogContent>
    </Dialog>
  );
}

/** Field boxes are 1240 x 84 at x 100; the labels sit at the frame's own x. */
const FIELDS = [
  { top: 658, label: "اسم القائمة", labelLeft: 1178, labelWidth: 135 },
  { top: 765, label: "الوصف", labelLeft: 1223, labelWidth: 90 },
  { top: 871, label: "رابط صورة (اختياري)", labelLeft: 1045, labelWidth: 268 },
] as const;

export function CreateListSheet({
  open,
  onOpenChange,
  onSave,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave?: () => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const [values, setValues] = useState(["", "", ""]);
  const create = useCreateRevisionList();

  /* `CreateRevisionListDto` is name, description and an image *URL* - there is
     no upload route for a list cover, so the third box takes a link. */
  const [name, description, imageUrl] = values;

  const submit = () =>
    create.mutate(
      { name: name.trim(), description: description.trim(), imageUrl },
      {
        onSuccess: () => {
          setValues(["", "", ""]);
          onSave?.();
        },
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        placement="sheet"
        showClose={false}
        returnFocusTo={returnFocusTo}
        overlayClassName={SCRIM}
        className={SHEET}
      >
        <SheetPanel height={553}>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="إغلاق"
            className="focus-visible:ring-ring absolute rounded-xs outline-none focus-visible:ring-2"
            style={{
              left: u(100),
              top: u(514 - 471),
              width: u(22),
              height: u(20.625),
            }}
          >
            <img
              src={sheetCloseSrc}
              alt=""
              className="absolute max-w-none select-none"
              style={{
                left: "-0.57%",
                top: 0,
                width: "101.14%",
                height: "107.27%",
              }}
            />
          </button>

          <DialogTitle asChild>
            <Run left={1110} top={500 - 471} width={233} size={33.1}>
              إنشاء قائمة جديدة
            </Run>
          </DialogTitle>

          <SheetRule top={578 - 471} />

          <button
            type="button"
            onClick={submit}
            disabled={name.trim().length === 0 || create.isPending}
            className="focus-visible:ring-ring absolute rounded-xs text-center whitespace-nowrap text-[#1684ff] outline-none focus-visible:ring-2 disabled:opacity-50"
            style={{
              left: u(100),
              top: u(587 - 471),
              width: u(144),
              height: u(72),
              fontSize: u(30),
              lineHeight: u(71.718),
            }}
          >
            {create.isPending ? "جارٍ الحفظ…" : "حفظ القائمة"}
          </button>

          {create.isError ? (
            <Run left={300} top={587 - 471} width={800} size={24} color="#b91c1c">
              تعذر إنشاء القائمة
            </Run>
          ) : null}

          {FIELDS.map((field, index) => (
            <input
              key={field.top}
              type="text"
              value={values[index]}
              onChange={(event) =>
                setValues((current) =>
                  current.map((value, i) =>
                    i === index ? event.target.value : value,
                  ),
                )
              }
              id={`se-list-field-${index}`}
              aria-label={field.label}
              placeholder={field.label}
              className="absolute bg-white outline-none placeholder:text-black focus-visible:border-[#1684ff]"
              style={{
                left: u(100),
                top: u(field.top - 471),
                width: u(1240),
                height: u(84),
                border: `${u(2)} solid #737373`,
                borderRadius: u(10),
                fontSize: u(30),
                textAlign: "end",
                /* Each label sits at its own x in the frame, which is the same
                   inset from the field's end in every case. */
                paddingInlineEnd: u(1340 - field.labelLeft - field.labelWidth),
              }}
            />
          ))}

          {/* The picture field carries its own add control. `POST /lists`
              takes an `imageUrl` string and there is no upload endpoint behind
              it, so the plus cannot open a file picker - it puts the caret in
              the URL field beside it, which is the field that actually feeds
              the request. */}
          <button
            type="button"
            aria-label="إضافة صورة"
            onClick={() =>
              document.getElementById(`se-list-field-${FIELDS.length - 1}`)
                ?.focus()
            }
            className="focus-visible:ring-ring absolute outline-none focus-visible:ring-2"
            style={{
              left: u(970),
              top: u(886 - 471),
              width: u(53),
              height: u(53),
              borderRadius: u(10),
            }}
          >
            <img
              src={plusSrc}
              alt=""
              className="absolute max-w-none select-none"
              style={{
                left: "-7.55%",
                top: 0,
                width: "115.1%",
                height: "115.09%",
              }}
            />
          </button>
        </SheetPanel>
      </DialogContent>
    </Dialog>
  );
}
