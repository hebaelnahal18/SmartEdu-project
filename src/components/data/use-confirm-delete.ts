import { useState } from "react";

/**
 * Holds the record a destructive action is waiting on.
 *
 * Every admin table needs the same three things - which row is queued, a way
 * to ask about it, and a way to forget it - so the wiring lives here rather
 * than being repeated on six screens.
 *
 * Deliberately effect-free: the caller closes the dialog from the mutation's
 * own `onSuccess`, so it stays open and keeps showing its error until the
 * server has confirmed the delete.
 *
 * Lives apart from `ConfirmDialog` so that file exports only a component and
 * fast refresh keeps working in both.
 */
export function useConfirmDelete<T>() {
  const [target, setTarget] = useState<T | null>(null);

  return {
    target,
    isOpen: target !== null,
    ask: (record: T) => setTarget(record),
    dismiss: () => setTarget(null),
  };
}
