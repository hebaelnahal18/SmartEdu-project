import { useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FileUploadField } from "@/components/forms/FileUploadField";
import { dateTimeAr } from "@/lib/api-format";
import { QueryBoundary, ErrorState } from "@/components/data/QueryBoundary";
import { StudentPageHeader } from "@/portals/student/components/StudentPageHeader";
import {
  useStudentAssignment,
  useSubmitAssignment,
} from "@/hooks/api/useStudent";
import { studentService } from "@/services/student.service";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/hooks/api/queryKeys";

/**
 * Assignment detail and submission.
 *
 * Three frames, one screen, because they are three states of it rather than
 * three destinations:
 *
 * - `2123:797` the brief, with a single "اضافة تسليم" action
 * - `2250:1883` the upload panel open, with the clock still running
 * - `2123:805` submitted: the attached file, and edit / remove
 *
 * Which of the three shows is now decided by the API's `submission` field
 * rather than by local state; the panel is the only genuinely local bit.
 *
 * The status line at the inline-end edge changes with the state, which is what
 * the frames do: a countdown while the work is outstanding, `مسلم` once it is
 * in.
 */
export default function StudentAssignmentDetailPage() {
  const { subjectId = "", assignmentId } = useParams();
  const id = Number(assignmentId);
  const query = useStudentAssignment(Number.isFinite(id) ? id : undefined);
  const submit = useSubmitAssignment();
  const queryClient = useQueryClient();

  const [uploading, setUploading] = useState(false);
  const [picked, setPicked] = useState<File[]>([]);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  /* `disabled={submit.isPending}` cannot stop a double tap: clicks in the same
     tick all run before React re-renders with the pending flag, so three taps
     sent three concurrent multipart uploads. The API upserts, so they did not
     leave three rows behind - they raced to be the one stored, and uploaded the
     file three times to settle it. The latch is read and set synchronously
     inside the handler, so only the first gets through, and it clears on settle
     so a failed attempt can still be retried. */
  const posting = useRef(false);

  const submission = query.data?.submission ?? null;

  const removeSubmission = async () => {
    if (!submission) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      await studentService.deleteSubmission(submission.id);
      await queryClient.invalidateQueries({
        queryKey: queryKeys.student.assignment(id),
      });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.student.assignments(),
      });
    } catch (error) {
      /* Without this the rejection escaped the click handler and the row just
         sat there still saying مسلم - the student had no way to know the
         removal had not happened. */
      setRemoveError(
        error instanceof Error ? error.message : "تعذر إزالة التسليم",
      );
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="se-page flex flex-col gap-5">
      <StudentPageHeader
        backTo={`/student/assignments/${subjectId}`}
        backLabel="العودة للواجبات"
      />

      <QueryBoundary
        query={query}
        fallback={
          <div className="flex flex-col gap-5">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-[220px] rounded-md" />
            <Skeleton className="mx-auto h-11 w-32 rounded-sm" />
          </div>
        }
      >
        {({ assignment }) => (
          <>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-base font-semibold">
                <Icon name="upload" size={20} className="text-destructive" />
                واجب مستحق
              </span>

              {submission ? (
                <span className="text-success text-sm font-medium">مسلم</span>
              ) : (
                <span className="text-muted-foreground text-sm tabular-nums">
                  {assignment.statusTextAr || dateTimeAr(assignment.dueDate)}
                </span>
              )}
            </div>

            <article className="border-border overflow-hidden rounded-md border">
              <h1 className="bg-primary text-primary-foreground px-5 py-4 text-center text-base font-bold">
                {assignment.title}
              </h1>

              <div className="bg-card flex flex-col gap-2 p-5">
                <dl className="flex flex-col gap-1 text-start text-sm">
                  <div>
                    <dt className="inline font-bold">{"المادة : "}</dt>
                    <dd className="inline">{assignment.subjectName}</dd>
                  </div>
                  <div>
                    <dt className="inline font-bold">{"يغلق : "}</dt>
                    {/* Not `dueDateText`: the API builds that one in English. */}
                    <dd className="inline">{dateTimeAr(assignment.dueDate)}</dd>
                  </div>
                </dl>

                <hr className="border-border my-2" />

                <p className="text-start text-sm">
                  {assignment.description || assignment.notes}
                </p>
              </div>
            </article>

            {submit.isError ? (
              <ErrorState message={submit.error.message} className="py-4" />
            ) : null}

            {removeError ? (
              <ErrorState message={removeError} className="py-4" />
            ) : null}

            {uploading ? (
              <div className="flex flex-col gap-3">
                <FileUploadField
                  label="تصفح من الجهاز"
                  constraints="أقصى حجم للملف: 20 ميغا بايت، الحد الأقصى لعدد الملفات: 1"
                  acceptedLabel="كل أنواع الملفات"
                  onFilesChange={setPicked}
                />
                <div className="flex justify-center gap-3">
                  <Button
                    disabled={picked.length === 0 || submit.isPending}
                    onClick={() => {
                      if (posting.current) return;
                      posting.current = true;

                      const body = new FormData();
                      // Field names are Swagger's own: `File`, `TextAnswer`.
                      body.append("File", picked[0]);
                      // Closed here rather than in an effect: leaving the
                      // panel open over a successful upload would show the
                      // picker on top of the file it just accepted.
                      submit.mutate(
                        { id, body },
                        {
                          onSuccess: () => {
                            setUploading(false);
                            setPicked([]);
                          },
                          onSettled: () => {
                            posting.current = false;
                          },
                        },
                      );
                    }}
                  >
                    {submit.isPending ? "جارٍ التسليم…" : "تسليم"}
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={submit.isPending}
                    onClick={() => {
                      setUploading(false);
                      setPicked([]);
                    }}
                  >
                    إلغاء
                  </Button>
                </div>
              </div>
            ) : null}

            {submission && !uploading ? (
              <>
                <p className="flex items-center justify-start gap-2 text-sm">
                  <Icon name="file" size={18} className="text-destructive" />
                  <a
                    href={submission.fileUrl || "#"}
                    className="text-primary hover:underline"
                    dir="auto"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {submission.fileUrl
                      ? decodeURIComponent(
                          submission.fileUrl.split("/").pop() ?? "الملف المرفق",
                        )
                      : "الملف المرفق"}
                  </a>
                  {/* Trailing marker on a link that opens the file, so it aims
                      the way the link goes rather than back at its own
                      label. */}
                  <Icon
                    name="chevronEnd"
                    size={16}
                    className="text-muted-foreground"
                  />
                </p>

                {/* The frame pairs a filled action with an outlined one; the
                    filled one is the primary path back into the upload
                    panel. */}
                <div className="flex justify-center gap-3">
                  <Button onClick={() => setUploading(true)}>
                    تحرير التسليم
                  </Button>
                  <Button
                    variant="outline"
                    disabled={removing}
                    onClick={removeSubmission}
                  >
                    {removing ? "جارٍ الإزالة…" : "ازالة التسليم"}
                  </Button>
                </div>
              </>
            ) : null}

            {!submission && !uploading ? (
              <Button className="mx-auto" onClick={() => setUploading(true)}>
                اضافة تسليم
              </Button>
            ) : null}
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
