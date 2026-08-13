import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { TonePill, type PillTone } from "@/components/data/TonePill";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/QueryBoundary";
import { queryFailure } from "@/lib/query-failure";
import { useGuardianAssignmentDetail } from "@/hooks/api/useGuardian";
import {
  dateAr,
  displayDate,
  statusKey,
  statusLabel,
  timeAr,
} from "@/lib/api-format";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { GuardianAssignmentDetail } from "@/api/types/guardian";

/**
 * One assignment in full (frames `2672:3443` and `2672:3460`).
 *
 * A full-height drawer standing against the inline-end edge - beside the table
 * it was opened from rather than over it - carrying three bordered cards and a
 * footer that returns to the list.
 *
 * Held apart from the table so the detail query only mounts once a row has been
 * opened: the list screen should not fetch a detail nobody asked for.
 *
 * **Direction.** Figma exports these frames left-to-right while they read
 * right-to-left, so every icon/label pair below is written glyph-first. The one
 * deliberate exception is the stepper, which the frame really does run
 * left-to-right - "تم الإسناد" at the left, "تم التقييم" at the right - so it
 * carries `dir="ltr"` rather than being mirrored into the page's direction.
 *
 * **Scale.** The frame is drawn on a 596-wide artboard and sets its body copy
 * at 20-24px; the panel it actually renders in is 452 at most, where those
 * sizes overflow it. Every size here is roughly two thirds of the frame's, so
 * the whole drawer fits its own height at typical content lengths. The body
 * keeps `overflow-y-auto` as a backstop: a long description or a fifth
 * attachment has to be reachable, and clipping it would be worse than a
 * scrollbar that normally never appears.
 */

/** The frame's own tint for the summary strip and its subject disc. */
const STRIP_TINT = "bg-[#fff4f4]";
const DISC_TINT = "bg-[rgba(238,58,11,0.13)] text-[#ee3a0b]";

const STATUS_PILL: Record<string, PillTone> = {
  completed: "success",
  submitted: "success",
  inprogress: "info",
  pending: "info",
  notstarted: "info",
  late: "danger",
  overdue: "danger",
};

/**
 * The four stages the endpoint reports.
 *
 * `flag` says whether the stage is reached and `label` carries the Arabic name,
 * so every word on the stepper is the API's rather than ours. The glyphs are
 * chosen per stage: the frame draws the same placeholder on both unreached
 * nodes, which says nothing about what either one is.
 */
const STAGES: {
  flag: "assigned" | "inProgress" | "submitted" | "completed";
  label: "assignedText" | "inProgressText" | "submittedText" | "completedText";
  icon: IconName;
}[] = [
  { flag: "assigned", label: "assignedText", icon: "success" },
  { flag: "inProgress", label: "inProgressText", icon: "clock" },
  { flag: "submitted", label: "submittedText", icon: "upload" },
  { flag: "completed", label: "completedText", icon: "leaderboard" },
];

export function AssignmentDetailDrawer({
  assignmentId,
  onClose,
}: {
  assignmentId: number | null;
  onClose: () => void;
}) {
  const detail = useGuardianAssignmentDetail(assignmentId ?? undefined);
  const data = detail.data;
  const assignment = data?.assignment;
  const failure = queryFailure(detail);

  return (
    <Dialog open={assignmentId !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        placement="drawer"
        showClose={false}
        className="gap-0 px-5 py-6"
      >
        {/* The frame's own header: the title at the inline-start edge and a
            bare close at the other, where the shared control would otherwise
            float over the first card. */}
        <div className="flex shrink-0 items-center justify-between gap-6">
          <DialogTitle className="text-[20px] leading-normal font-bold text-black">
            تفاصيل الواجب
          </DialogTitle>

          <DialogClose
            aria-label="إغلاق"
            className="hover:bg-muted focus-visible:ring-ring shrink-0 rounded-xs p-1 transition-colors outline-none focus-visible:ring-2"
          >
            <Icon name="close" size={20} />
          </DialogClose>
        </div>

        {/* Named for assistive tech even before the payload lands, so the
            drawer is never announced as an untitled region. */}
        <DialogDescription className="sr-only">
          {assignment
            ? `${assignment.title ?? ""} - ${assignment.subjectName ?? ""}`
            : "جارٍ تحميل تفاصيل الواجب"}
        </DialogDescription>

        <div className="mt-5 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto">
          {detail.isPending ? (
            <div className="flex flex-col gap-4" role="status" aria-busy="true">
              <span className="sr-only">جارٍ التحميل…</span>
              <Skeleton className="h-[132px] rounded-[10px]" />
              <Skeleton className="h-[188px] rounded-[10px]" />
              <Skeleton className="h-[148px] rounded-[10px]" />
            </div>
          ) : failure ? (
            <ErrorState
              message={failure.message}
              onRetry={
                failure.isTransient ? () => void detail.refetch() : undefined
              }
            />
          ) : !data || !assignment ? (
            <EmptyState message="لم يتم العثور على هذا الواجب" />
          ) : (
            <>
              <SummaryCard assignment={assignment} />
              <ProgressCard data={data} />
              <ContentCard data={data} />
            </>
          )}
        </div>

        {/* Closing *is* returning to the list: the drawer is opened from the
            assignments table it stands beside, so this needs no route. */}
        <Button
          onClick={onClose}
          className="bg-brand-pink-700 hover:bg-brand-pink-700/90 mt-5 h-auto w-full shrink-0 gap-3 rounded-md py-2 text-[14px] font-semibold text-white"
        >
          عرض جميع الواجبات
          <Icon name="assignments" size={18} />
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/** Title, subject, status, and when it is due. */
function SummaryCard({
  assignment,
}: {
  assignment: NonNullable<GuardianAssignmentDetail["assignment"]>;
}) {
  const key = statusKey(assignment.status);

  return (
    <section className="border-border flex flex-col gap-2.5 rounded-[10px] border pb-2.5">
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-3",
          STRIP_TINT,
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          {/* The frame draws a per-subject illustration here. Nothing in the
              API names one - there is no subject icon or colour field - so the
              disc keeps the frame's tint and takes the portal's own assignment
              glyph rather than showing a science picture over اللغة العربية. */}
          <span
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-full",
              DISC_TINT,
            )}
          >
            <Icon name="assignments" size={22} />
          </span>

          <div className="flex min-w-0 flex-col gap-1 text-start">
            <p className="line-clamp-2 text-[15px] leading-snug font-semibold text-black">
              {assignment.title}
            </p>
            <p className="truncate text-[12px] leading-normal text-[#606085]">
              {assignment.subjectName}
            </p>
          </div>
        </div>

        <TonePill tone={STATUS_PILL[key] ?? "neutral"}>
          {statusLabel(assignment.status, assignment.statusText)}
        </TonePill>
      </div>

      {/* Both rows are rebuilt from the structured `dueDate` rather than from
          the API's own `dueDateText` / `timeText`, which it composes in English
          ("2026-05-22 11:00 PM") - Latin digits and a Latin meridiem on an
          Arabic line. */}
      <MetaRow icon="schedule" label="تاريخ التسليم">
        {dateAr(assignment.dueDate)}
      </MetaRow>
      <MetaRow icon="clock" label="الوقت">
        {timeAr(assignment.dueDate)}
      </MetaRow>
    </section>
  );
}

function MetaRow({
  icon,
  label,
  children,
}: {
  icon: IconName;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-3">
      <span className="text-muted-foreground flex items-center gap-1.5 text-[12px] font-medium">
        <Icon name={icon} size={14} />
        {label}
      </span>
      <span className="text-foreground text-[12px] font-medium whitespace-nowrap">
        {children}
      </span>
    </div>
  );
}

/** The stepper, and the teacher's note under it. */
function ProgressCard({ data }: { data: GuardianAssignmentDetail }) {
  const progress = data.progress;
  /* The stage the student is actually on: the first one not yet reached. With
     every stage reached this is -1, which leaves them all rendered as done. */
  const current = STAGES.findIndex((stage) => !progress?.[stage.flag]);

  /* Sub-captions, each from the payload that proves them. The one exception is
     "لم يتم التسليم بعد", which is not a field - it states the absence of a
     `submission`, and is shown only while there genuinely is none. */
  const captions: (string[] | null)[] = [
    [dateAr(data.assignment?.createdAt), timeAr(data.assignment?.createdAt)],
    data.submission ? null : ["(لم يتم التسليم بعد)"],
    data.submission ? [displayDate(data.submission.submittedAtText)] : null,
    data.submission && data.submission.grade !== null
      ? [`الدرجة: ${formatNumber(data.submission.grade)}`]
      : null,
  ];

  return (
    <section className="border-border flex flex-col gap-4 rounded-[10px] border px-3 py-3">
      <div className="flex flex-col gap-3">
        <h3 className="flex items-center gap-2.5 text-[15px] leading-normal font-semibold text-black">
          <Icon name="reports" size={18} className="text-brand-pink-700" />
          تقدم الطالب
        </h3>

        {/* `dir="ltr"`: the frame runs this stepper left-to-right, so the first
            stage sits at the left and the track fills toward the right. Only
            the track is flipped - each caption keeps the page's own
            direction. */}
        <ol dir="ltr" className="flex items-start">
          {STAGES.map((stage, i) => {
            const done = Boolean(progress?.[stage.flag]);
            const isCurrent = i === current;
            const caption = captions[i];

            return (
              <li
                key={stage.flag}
                className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
              >
                <div className="flex w-full items-center">
                  {/* Half-width rules either side of the node join it to its
                      neighbours without a separate track element, so the
                      columns can stay evenly divided at any width. */}
                  <span
                    aria-hidden
                    className={cn(
                      "h-px flex-1",
                      i === 0 ? "bg-transparent" : "bg-border",
                    )}
                  />
                  <StageNode
                    icon={stage.icon}
                    state={done ? "done" : isCurrent ? "current" : "pending"}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "h-px flex-1",
                      i === STAGES.length - 1 ? "bg-transparent" : "bg-border",
                    )}
                  />
                </div>

                <div dir="rtl" className="flex w-full min-w-0 flex-col items-center gap-0.5">
                  <p className="text-center text-[11px] leading-tight font-semibold text-balance text-black">
                    {progress?.[stage.label]}
                  </p>
                  {caption?.map((line) => (
                    <p
                      key={line}
                      className="text-center text-[10px] leading-tight text-balance text-[#606085]"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* The frame's own sentence is the empty state - it is what a note reads
          before the teacher has written one - so it stands in only when
          `teacherNotes` is genuinely empty. */}
      <div className="bg-brand-violet-50 flex flex-col gap-2 rounded-[10px] p-2.5">
        <h4 className="flex items-center gap-2.5 text-[14px] leading-normal font-semibold text-black">
          <Icon name="lessons" size={18} className="text-brand-pink-700" />
          ملاحظات المعلم
        </h4>
        <p className="text-body text-start text-[12px] leading-relaxed font-medium">
          {data.teacherNotes || "سيتم تقييم الواجب بعد تسليمه"}
        </p>
      </div>
    </section>
  );
}

function StageNode({
  icon,
  state,
}: {
  icon: IconName;
  state: "done" | "current" | "pending";
}) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full border",
        state === "done" && "bg-success border-success text-white",
        state === "current" &&
          "border-brand-blue bg-brand-blue/10 text-brand-blue",
        state === "pending" && "border-muted-foreground/60 bg-muted-foreground/10 text-muted-foreground",
      )}
    >
      <Icon
        name={state === "done" ? "success" : icon}
        size={18}
        variant={state === "done" ? "Bold" : "Linear"}
      />
    </span>
  );
}

/** The brief, and anything the teacher attached to it. */
function ContentCard({ data }: { data: GuardianAssignmentDetail }) {
  const attachments = data.attachments ?? [];

  return (
    <section className="border-border flex flex-col gap-4 rounded-[10px] border px-3 py-3">
      <div className="flex flex-col gap-2 rounded-md bg-white p-2.5">
        <h3 className="flex items-center gap-2.5 text-[14px] leading-normal font-semibold text-black">
          <Icon name="lessons" size={18} className="text-brand-pink-700" />
          وصف الواجب
        </h3>
        <p className="text-body text-start text-[12px] leading-relaxed font-medium">
          {data.assignment?.description || "لا يوجد وصف لهذا الواجب"}
        </p>
      </div>

      {attachments.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-2 text-[14px] leading-normal font-semibold text-black">
            <Icon name="attach" size={16} className="text-brand-pink-700" />
            المرفقات
          </h3>

          <ul className="flex flex-col gap-2">
            {attachments.map((file) => (
              <li key={file.fileUrl}>
                <AttachmentRow
                  fileName={file.fileName}
                  fileUrl={file.fileUrl}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

/**
 * The extension, upper-cased.
 *
 * The frame's caption reads "PDF • 245 KB". `attachments[]` carries only a
 * `fileName` and a `fileUrl` - no size and no content type - so the kind is
 * derived from the name and the size is left out rather than invented.
 */
function fileKind(fileName: string | null | undefined): string {
  const extension = (fileName ?? "").split(".").pop() ?? "";
  return /^[a-z0-9]{1,5}$/i.test(extension) ? extension.toUpperCase() : "ملف";
}

function AttachmentRow({
  fileName,
  fileUrl,
}: {
  fileName: string;
  fileUrl: string;
}) {
  return (
    /* The whole row opens the file. The frame closes it with a kebab, but the
       only thing the API offers for an attachment is its URL - a menu would
       have one entry, or none - so the trailing slot carries the action
       itself. */
    <a
      href={fileUrl}
      target="_blank"
      rel="noreferrer"
      className="focus-visible:ring-ring flex items-center justify-between gap-3 rounded-sm border border-[#f1f1f1] bg-white px-2 py-2 transition-colors hover:bg-muted/50 outline-none focus-visible:ring-2"
    >
      <span className="flex min-w-0 items-center gap-1">
        <span className="bg-muted flex w-9 shrink-0 items-center justify-center rounded-xs p-1">
          <Icon name="file" size={20} className="text-muted-foreground" />
        </span>
        <span className="flex min-w-0 flex-col gap-1.5 text-start">
          <span className="truncate text-[12px] leading-normal font-medium text-black">
            {fileName}
          </span>
          <span className="text-[10px] leading-normal text-[#606085]">
            {fileKind(fileName)}
          </span>
        </span>
      </span>

      <Icon
        name="download"
        size={18}
        label={`تنزيل ${fileName}`}
        className="text-muted-foreground shrink-0"
      />
    </a>
  );
}
