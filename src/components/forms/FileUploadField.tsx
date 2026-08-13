import { useId, useState } from "react";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * File picker used for assignment submissions and logo uploads.
 *
 * The native input stays in the DOM and is visually hidden rather than replaced
 * by a div, so keyboard focus, the file dialog and form semantics all work
 * without being reimplemented. The label is the control.
 */
export function FileUploadField({
  label,
  hint,
  accept,
  multiple,
  constraints,
  acceptedLabel,
  onFilesChange,
  className,
}: {
  label: string;
  hint?: string;
  accept?: string;
  multiple?: boolean;
  /**
   * Size and count limits, stated above the drop zone. Supplying these switches
   * the field to the panel treatment `2250:1883` draws; without them it stays
   * the compact row the teacher settings form uses.
   */
  constraints?: string;
  /** What the picker will take, e.g. "كل أنواع الملفات". */
  acceptedLabel?: string;
  /**
   * The picked `File` objects. The field keeps rendering the chosen names on
   * its own; this is only for callers that have to upload them.
   */
  onFilesChange?: (files: File[]) => void;
  className?: string;
}) {

  const id = useId();
  const [files, setFiles] = useState<string[]>([]);
  const panel = Boolean(constraints || acceptedLabel);

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        panel && "bg-brand-blue-100 gap-4 rounded-lg p-6",
        className,
      )}
    >
      {panel ? (
        <div className="flex flex-col gap-2 text-start text-sm">
          {constraints ? <p>{constraints}</p> : null}
          {acceptedLabel ? (
            <div>
              <p>أنواع الملفات المقبولة:</p>
              <ul className="list-inside list-disc">
                <li>{acceptedLabel}</li>
              </ul>
            </div>
          ) : null}
          <hr className="border-brand-ink/20 mt-2" />
        </div>
      ) : null}

      <label
        htmlFor={id}
        className={cn(
          "flex cursor-pointer items-center transition-colors focus-within:ring-2 focus-within:ring-ring",
          panel
            ? "flex-col gap-3 rounded-sm py-4 text-center"
            : "border-input hover:border-primary justify-center gap-2 rounded-sm border border-dashed px-4 py-6 text-sm font-medium",
        )}
      >
        <Icon
          name={panel ? "gallery" : "upload"}
          size={panel ? 40 : 20}
          className="text-muted-foreground"
        />
        {panel ? (
          <>
            <span className="text-sm">
              تستطيع سحب وإفلات الصور او الملفات هنا لإضافتها
            </span>
            <span className="bg-card text-primary rounded-sm px-6 py-3 text-sm font-medium">
              {label}
            </span>
          </>
        ) : (
          label
        )}
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []);
            setFiles(picked.map((f) => f.name));
            onFilesChange?.(picked);
          }}
        />
      </label>

      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}

      {files.length > 0 ? (
        <ul className="flex flex-col gap-1" aria-live="polite">
          {files.map((name) => (
            <li
              key={name}
              className="border-border flex items-center gap-2 rounded-xs border px-3 py-2 text-sm"
            >
              <Icon name="attach" size={14} className="text-muted-foreground" />
              <span className="truncate" dir="auto">
                {name}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
