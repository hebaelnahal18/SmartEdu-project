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
import type { ApiError } from "@/api/interceptors/error";

/**
 * A destructive action, confirmed before it runs.
 *
 * Every delete in the admin portal fired straight from the row's icon button:
 * one click on a small ghost control, no prompt, no undo, and a student,
 * teacher, lesson, quiz, assignment or announcement was gone. Records that can
 * only be recreated by hand are one stray click away from being destroyed, and
 * an admin table puts that click a few pixels from "view" and "edit".
 *
 * So the mutation runs from here instead. The dialog names the exact record,
 * the confirming button is the destructive one, the default focus is Cancel,
 * and a failure is reported in place rather than closing over the top of it.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  isPending = false,
  error,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Names the record, so nobody confirms the wrong row. */
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isPending?: boolean;
  error?: ApiError | null;
  onConfirm: () => void;
}) {

  /**
   * One confirmation, one request.
   *
   * `disabled={isPending}` is not a guard against a fast double-click: the
   * flag only turns true after React has re-rendered, so every click landing
   * in the same tick sees the button still enabled. Hammering the confirm
   * button fired five DELETEs for one record - the first succeeded and the
   * rest came back 404, so the last response won and a *successful* delete
   * reported failure to the admin. A ref flips synchronously, before the
   * browser can deliver the next click.
   */
  const firing = useRef(false);

  // Cleared when the dialog closes or the mutation settles, so the same dialog
  // can be used again - including to retry after a genuine failure.
  useEffect(() => {
    if (!open || !isPending) firing.current = false;
  }, [open, isPending]);

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="max-w-md" showClose={!isPending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {error ? (
          <DialogBody>
            <ErrorState message={error.message} className="py-2" />
          </DialogBody>
        ) : null}

        <DialogFooter className="flex-row justify-end gap-2">
          {/* Cancel first and focused: the safe way out is the default, and a
              stray Enter on an open dialog dismisses rather than destroys. */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            autoFocus
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel ?? "إلغاء"}
          </Button>
          <Button
            type="button"
            size="sm"
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={isPending}
            onClick={() => {
              if (firing.current || isPending) return;
              firing.current = true;
              onConfirm();
            }}
          >
            {isPending ? "جارٍ الحذف…" : (confirmLabel ?? "حذف")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

