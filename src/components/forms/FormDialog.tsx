import { useEffect, useRef } from "react";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/data/QueryBoundary";
import { Form } from "@/components/forms/FormField";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import type { ApiError } from "@/api/interceptors/error";

/**
 * The chrome around every "add a record" form in the product.
 *
 * The creation forms - student, teacher, guardian, assignment - differ only in
 * their fields; the dialog, the submit guard, the failure panel and the reset
 * on close are the same problem four times, so they are solved once here and
 * the callers supply their own `react-hook-form` instance and field layout.
 *
 * **One press, one record.** `disabled={isPending}` does not stop a fast
 * double-click: the flag only turns true after React re-renders, so every click
 * landing in the same tick sees the button still enabled. These endpoints
 * create records - a second POST is a duplicate student, not a wasted request -
 * so a ref is flipped synchronously, before the browser can deliver the next
 * click. Same guard `ConfirmDialog` uses for deletes.
 */
export function FormDialog<TFieldValues extends FieldValues>({
  open,
  onOpenChange,
  title,
  description,
  form,
  onSubmit,
  isPending = false,
  error,
  submitLabel = "حفظ",
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  form: UseFormReturn<TFieldValues>;
  onSubmit: (values: TFieldValues) => void;
  isPending?: boolean;
  error?: ApiError | null;
  submitLabel?: string;
  children: React.ReactNode;
}) {
  const firing = useRef(false);

  /* Cleared when the dialog closes or the request settles, so the same dialog
     can be used again - including to retry after a genuine failure. */
  useEffect(() => {
    if (!open || !isPending) firing.current = false;
  }, [open, isPending]);

  /* A cancelled form starts clean next time. Reset on close rather than on
     open: leaving a half-typed record in the fields is how the previous
     person's name ends up submitted for the next one. */
  const reset = form.reset;
  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !isPending && onOpenChange(next)}
    >
      <DialogContent className="max-w-2xl" showClose={!isPending}>
        <Form
          form={form}
          onSubmit={(values) => {
            if (firing.current || isPending) return;
            firing.current = true;
            onSubmit(values);
          }}
          className="flex min-h-0 flex-col"
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>

          <DialogBody className="pb-2">{children}</DialogBody>

          <DialogFooter className="flex-row justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" size="sm" disabled={isPending}>
              {isPending ? "جارٍ الحفظ…" : submitLabel}
            </Button>
          </DialogFooter>

          {/* Below the actions, in the flow of the dialog, so a validation
              failure from the server does not push the buttons off screen. */}
          {error ? (
            <div className="px-6 pb-6">
              <ErrorState message={error.message} className="py-2" />
            </div>
          ) : null}
        </Form>
      </DialogContent>
    </Dialog>
  );
}
