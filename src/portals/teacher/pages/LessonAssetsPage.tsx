import { useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import { TonePill } from "@/components/data/TonePill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/data/ConfirmDialog";
import { useConfirmDelete } from "@/components/data/use-confirm-delete";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/data/QueryBoundary";
import { formatNumber } from "@/lib/format";
import {
  useDeleteLessonContent,
  useTeacherClasses,
  useTeacherClassLessons,
  useTeacherLessonFiles,
  useTeacherLessonVideos,
  useUpdateLessonAsset,
  useUploadLessonAsset,
} from "@/hooks/api/useTeacher";
import {
  EditLessonAssetDialog,
  type EditableAsset,
} from "@/portals/teacher/components/EditLessonAssetDialog";
import type { IconName } from "@/components/icons";
import { countUnit } from "@/lib/api-format";

/**
 * Per-kind copy. This is interface text, not data - the API returns the files
 * and videos themselves, never the words around them.
 */
const COPY: Record<
  "videos" | "files",
  {
    title: string;
    icon: IconName;
    addLabel: string;
    filterLabel: string;
    measureHeader: string;
    dropTitle: string;
    dropHint: string;
    dropAction: string;
    deleteTitle: string;
  }
> = {
  videos: {
    title: "الفيديوهات",
    icon: "view",
    addLabel: "إضافة فيديو",
    filterLabel: "جميع الفيديوهات",
    measureHeader: "النوع",
    dropTitle: "إضافة فيديو جديد",
    dropHint: "ارفع MP4 أو MOV أو WebM (الحد الأقصى ٥٠٠ م.ب)",
    dropAction: "رفع الفيديو",
    deleteTitle: "حذف الفيديو؟",
  },
  files: {
    title: "الملفات والمصادر",
    icon: "resources",
    addLabel: "إضافة ملف",
    filterLabel: "جميع الملفات",
    measureHeader: "النوع",
    dropTitle: "إضافة ملف جديد",
    dropHint: "ارفع PDF أو DOCX أو PPTX (الحد الأقصى ٥٠ م.ب)",
    dropAction: "رفع الملف",
    deleteTitle: "حذف الملف؟",
  },
};

/**
 * Lesson asset manager, shared by the Videos and Files & Resources screens.
 *
 * Those two frames are the same screen with different nouns - same header,
 * filter row, table shape and upload panel - so this takes a config rather than
 * existing as two files that would drift apart on the first change.
 */
export default function TeacherLessonAssetsPage({
  kind,
}: {
  kind: "videos" | "files";
}) {
  const { classId = "", lessonId } = useParams();
  const config = COPY[kind];
  const [query, setQuery] = useState("");
  /** The row awaiting confirmation, or null when the dialog is closed. */
  const confirm = useConfirmDelete<{ contentId: number; title: string }>();
  /** The row being edited, or null when that dialog is closed. */
  const [editing, setEditing] = useState<EditableAsset | null>(null);

  /* As on the lesson hub: the route may name a lesson or only a class, and
     without one the class's first lesson stands in. */
  const classes = useTeacherClasses();
  const match = (classes.data?.classes ?? []).find(
    (c) => String(c.schoolClassId) === classId,
  );
  const classLessons = useTeacherClassLessons(
    lessonId ? undefined : match?.schoolClassId,
    lessonId ? undefined : match?.subjectId,
  );
  const resolvedId = lessonId
    ? Number(lessonId)
    : classLessons.data?.lessons[0]?.lessonId;

  /* The teacher-scoped asset routes, not `/api/Lessons/{id}/details`: only
     these carry `contentId` (which delete and edit need), the file size and
     the upload date this table draws. Both run, but only the one this screen
     is for is enabled. */
  const videos = useTeacherLessonVideos(kind === "videos" ? resolvedId : undefined);
  const files = useTeacherLessonFiles(kind === "files" ? resolvedId : undefined);
  const details = kind === "videos" ? videos : files;

  const upload = useUploadLessonAsset(resolvedId, kind);
  const update = useUpdateLessonAsset(resolvedId, kind);
  const remove = useDeleteLessonContent(resolvedId, kind);
  const filePicker = useRef<HTMLInputElement>(null);

  /** Videos and files differ field for field, so both fold into one row. */
  const assets = useMemo(() => {
    const rows =
      kind === "videos"
        ? (videos.data?.videos ?? []).map((v) => ({
            contentId: v.contentId,
            title: v.title,
            description: v.description,
            fileName: "",
            contentType: "فيديو",
            extension: "",
            /* The API reports a duration for a video and a size for a file;
               the column shows whichever the kind actually has. */
            measure: v.durationMinutes
              ? countUnit(v.durationMinutes, "minute")
              : "—",
            url: v.videoUrl,
          }))
        : (files.data?.files ?? []).map((f) => ({
            contentId: f.contentId,
            title: f.title,
            description: f.description,
            fileName: f.fileName,
            contentType: f.fileType,
            extension: f.fileExtension,
            measure: f.fileSizeMB
              ? `${formatNumber(Math.round(f.fileSizeMB * 10) / 10, "arabic")} م.ب`
              : "—",
            url: f.fileUrl,
          }));

    const term = query.trim();
    return rows.filter(
      (a) =>
        term === "" ||
        a.title.includes(term) ||
        (a.description ?? "").includes(term),
    );
  }, [videos.data, files.data, kind, query]);

  /**
   * The header button and the drop panel do the same thing, so they share one
   * hidden input. Swagger's multipart field names are `Title`, `Description`
   * and `VideoFile`/`File`, capitalised exactly like this.
   */
  const pickFile = () => filePicker.current?.click();
  const onPicked = (file: File | undefined) => {
    if (!file || !resolvedId) return;
    const body = new FormData();
    body.append("Title", file.name.replace(/\.[^.]+$/, ""));
    /* `Description` is NOT sent. Swagger lists it as optional, but the server
       binds it as required and rejects an empty string with "The Description
       field is required." - sending `""` here failed every single upload with a
       400. Omitting the part entirely is what it accepts. */
    body.append(kind === "videos" ? "VideoFile" : "File", file);
    upload.mutate(body);
  };

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="مسار التنقل" className="text-muted-foreground text-sm">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link to="/teacher" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الرئيسية
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link to="/teacher/classes" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الفصول
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link
              to={`/teacher/classes/${classId}/lesson`}
              className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2"
            >
              الدرس
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-foreground">
            {config.title}
          </li>
        </ol>
      </nav>

      <Link
        to={`/teacher/classes/${classId}/lesson`}
        className="text-primary focus-visible:ring-ring flex items-center gap-2 self-start rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
      >
        <Icon name="arrowStart" size={16} />
        العودة لتفاصيل الدرس
      </Link>

      {/* The screen names itself first and the actions close the row: on an RTL
          page the first child of a flex row is the right-hand one, so this
          order is what puts the heading at the reading edge. Inside the
          heading, the icon leads the way it does in the top bar. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="bg-primary text-primary-foreground flex size-12 shrink-0 items-center justify-center rounded-sm">
            <Icon name={config.icon} size={24} />
          </span>
          <h2 className="text-xl font-semibold">{config.title}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={filePicker}
            type="file"
            accept={kind === "videos" ? "video/*" : undefined}
            className="hidden"
            onChange={(event) => {
              onPicked(event.target.files?.[0]);
              // Clearing lets the same file be picked twice running.
              event.target.value = "";
            }}
          />
          <Button onClick={pickFile} disabled={!resolvedId || upload.isPending}>
            <Icon name="add" size={18} />
            {upload.isPending ? "جارٍ الرفع…" : config.addLabel}
          </Button>
          <Button variant="outline" asChild>
            <Link
              to={`/teacher/classes/${classId}/lesson${resolvedId ? `/${resolvedId}` : ""}`}
            >
              <Icon name="view" size={18} />
              معاينة
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">

        <div className="relative min-w-64 flex-1">
          <Icon
            name="search"
            size={18}
            className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث في الدروس..."
            className="pe-11"
            aria-label={`بحث في ${config.title}`}
          />
        </div>
      </div>

      <Table containerClassName="rounded-md border border-border">
        <TableHeader className="bg-surface-violet">
          <TableRow className="hover:bg-transparent">
            {[
              kind === "videos" ? "الفيديو" : "الملف",
              config.measureHeader,
              "الحجم",
              "الحالة",
              "الإجراءات",
            ].map((h) => (
              <TableHead
                key={h}
                className="text-foreground text-start text-sm font-semibold"
              >
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>

        <TableBody>
          {/* Idle-while-pending means the query is off for want of a lesson
              id, which is an empty table rather than a loading one. */}
          {details.isPending && details.fetchStatus !== "idle" ? (
            [0, 1, 2].map((i) => (
              <TableRow key={i}>
                <TableCell colSpan={5} className="h-20">
                  <Skeleton className="h-12 rounded-sm" />
                </TableCell>
              </TableRow>
            ))
          ) : assets.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={5}
                className="text-muted-foreground h-32 text-center"
              >
                لا توجد نتائج مطابقة
              </TableCell>
            </TableRow>
          ) : (
            assets.map((asset) => (
              <TableRow key={asset.contentId}>
                <TableCell>
                  {/* Thumbnail leads, text follows - the same reading order the
                      assignments table uses for its date chip. Written the
                      other way round the artwork landed at the row's far edge
                      and the column read as a mirror of itself. */}
                  <div className="flex items-center gap-3">
                    {/* Thumbnail slot; artwork drops in from the export. */}
                    <div
                      className="bg-surface-violet relative flex aspect-video w-28 shrink-0 items-center justify-center rounded-sm"
                      aria-hidden
                    >
                      <Icon
                        name={config.icon}
                        size={24}
                        className="text-brand-violet"
                      />
                      {asset.extension ? (
                        <span className="bg-foreground/80 text-2xs absolute bottom-1 start-1 rounded-xs px-1.5 py-0.5 font-semibold text-white uppercase">
                          {asset.extension.replace(".", "")}
                        </span>
                      ) : null}
                    </div>

                    <div className="min-w-0 text-start">
                      <p className="text-base font-semibold">{asset.title}</p>
                      <p className="text-muted-foreground text-sm">
                        {asset.description}
                      </p>
                      <p className="text-muted-foreground mt-1 text-xs" dir="auto">
                        {asset.fileName}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {asset.contentType}
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">
                  {asset.measure}
                </TableCell>
                <TableCell>
                  <TonePill tone="success">منشور</TonePill>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon-xs" asChild>
                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`فتح ${asset.title}`}
                      >
                        <Icon name="view" />
                      </a>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      disabled={update.isPending}
                      onClick={() => setEditing(asset)}
                      aria-label={`تعديل ${asset.title}`}
                    >
                      <Icon name="edit" />
                    </Button>
                    {/* Deleting lesson content is irreversible and there is no
                        undo anywhere in the API, so it asks first rather than
                        firing on a single stray click. */}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="text-destructive"
                      disabled={remove.isPending}
                      onClick={() => confirm.ask(asset)}
                      aria-label={`حذف ${asset.title}`}
                    >
                      <Icon name="delete" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <section className="border-primary/40 flex flex-col items-center gap-3 rounded-md border-2 border-dashed p-8 text-center">
        <span className="bg-surface-violet text-brand-violet flex size-12 items-center justify-center rounded-sm">
          <Icon name="upload" size={24} />
        </span>
        <div>
          <h3 className="text-base font-semibold">{config.dropTitle}</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            {config.dropHint}
          </p>
        </div>
        <Button onClick={pickFile} disabled={!resolvedId || upload.isPending}>
          {upload.isPending ? "جارٍ الرفع…" : config.dropAction}
        </Button>

        {upload.isError ? (
          <ErrorState message={upload.error.message} className="py-2" />
        ) : null}
        {/* The edit dialog reports its own failure, but a mutation that fails
            after the dialog has closed would otherwise be silent. */}
        {update.isError && editing === null ? (
          <ErrorState message={update.error.message} className="py-2" />
        ) : null}
      </section>

      <EditLessonAssetDialog
        asset={editing}
        kind={kind}
        lessonId={resolvedId}
        onOpenChange={(open) => !open && setEditing(null)}
      />

      {/* The shared confirmation, not a hand-rolled one. The copy this replaced
          was the same dialog written out again, and it had drifted: its buttons
          stacked vertically with the destructive one on top, it dismissed
          itself *before* the request rather than on success, and its failure was
          reported far away at the bottom of the page instead of in the dialog
          the teacher was looking at. */}
      <ConfirmDialog
        open={confirm.isOpen}
        onOpenChange={(next) => !next && confirm.dismiss()}
        title={config.deleteTitle}
        description={`سيُحذف «${confirm.target?.title ?? ""}» نهائيًا ولا يمكن التراجع عن ذلك.`}
        isPending={remove.isPending}
        error={remove.error}
        onConfirm={() =>
          confirm.target &&
          remove.mutate(confirm.target.contentId, { onSuccess: confirm.dismiss })
        }
      />
    </div>
  );
}
