import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FormDialog } from "@/components/forms/FormDialog";
import { FormField } from "@/components/forms/FormField";
import { Icon } from "@/components/icons";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useUpdateLessonAsset } from "@/hooks/api/useTeacher";

const schema = z.object({
  title: z.string().trim().min(2, "أدخل عنوان الملف"),
  description: z.string(),
});

type AssetForm = z.infer<typeof schema>;

export type EditableAsset = {
  contentId: number;
  title: string;
  description: string;
  fileName: string;
};

/**
 * Edit an uploaded video or file - `PUT
 * /api/TeacherDashboard/lesson-contents/{contentId}/video` (or `/file`).
 *
 * Every multipart part is optional on this route, which is what makes a rename
 * possible without re-uploading: the file picker is a *replacement*, and
 * leaving it untouched sends title and description only.
 *
 * `Description` is omitted rather than sent empty. The upload route binds it as
 * required despite the spec marking it optional and 400s on `""` - see
 * `LessonAssetsPage` - so the same guard is applied here rather than finding
 * out the same way twice.
 */
export function EditLessonAssetDialog({
  asset,
  kind,
  lessonId,
  onOpenChange,
}: {
  /** The row being edited, or null when the dialog is closed. */
  asset: EditableAsset | null;
  kind: "videos" | "files";
  lessonId: number | undefined;
  onOpenChange: (open: boolean) => void;
}) {
  const update = useUpdateLessonAsset(lessonId, kind);
  /* The replacement file is held outside `react-hook-form`: a `File` is not a
     value the resolver has anything to say about, and an `<input type="file">`
     cannot be given a value programmatically anyway. */
  const [replacement, setReplacement] = useState<File | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  const form = useForm<AssetForm>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", description: "" },
  });

  const reset = form.reset;
  useEffect(() => {
    if (!asset) return;
    reset({ title: asset.title ?? "", description: asset.description ?? "" });
  }, [asset, reset]);

  const noun = kind === "videos" ? "الفيديو" : "الملف";

  /* Cleared on close rather than in an effect on `asset`: the dialog is modal,
     so every move to another row goes through a close, and clearing from the
     handler avoids a setState that cascades a second render on open. */
  const setOpen = (open: boolean) => {
    if (!open) setReplacement(null);
    onOpenChange(open);
  };

  return (
    <FormDialog
      open={asset !== null}
      onOpenChange={setOpen}
      title={`تعديل ${noun}`}
      description={`عدّل البيانات، أو استبدل ${noun} المرفوع بآخر.`}
      form={form}
      isPending={update.isPending}
      error={update.error}
      submitLabel="حفظ التعديلات"
      onSubmit={(values) => {
        if (!asset) return;
        const body = new FormData();
        body.append("Title", values.title.trim());
        const description = values.description.trim();
        if (description) body.append("Description", description);
        if (replacement) body.append("File", replacement);

        update.mutate(
          { contentId: asset.contentId, body },
          { onSuccess: () => setOpen(false) },
        );
      }}
    >
      <div className="flex flex-col gap-4">
        <FormField
          control={form.control}
          name="title"
          label={`عنوان ${noun}`}
          required
        >
          {({ id, ...field }) => <Input id={id} {...field} />}
        </FormField>

        <FormField
          control={form.control}
          name="description"
          label="الوصف"
          description="اختياري"
        >
          {({ id, ...field }) => <Textarea id={id} {...field} />}
        </FormField>

        <div className="flex flex-col gap-2">
          <span className="text-foreground text-base font-medium">
            {`استبدال ${noun}`}
          </span>
          <input
            ref={picker}
            type="file"
            accept={kind === "videos" ? "video/*" : undefined}
            className="hidden"
            onChange={(event) => {
              setReplacement(event.target.files?.[0] ?? null);
              // Clearing lets the same file be picked twice running.
              event.target.value = "";
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => picker.current?.click()}
            >
              <Icon name="upload" size={18} />
              اختيار ملف
            </Button>
            {replacement ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => setReplacement(null)}
              >
                إلغاء الاستبدال
              </Button>
            ) : null}
          </div>
          <p className="text-muted-foreground text-sm" dir="auto">
            {replacement
              ? replacement.name
              : `سيبقى ${noun} الحالي${asset?.fileName ? ` (${asset.fileName})` : ""} كما هو`}
          </p>
        </div>
      </div>
    </FormDialog>
  );
}
