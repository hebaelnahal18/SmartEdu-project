import { useCallback, useSyncExternalStore } from "react";
import { useChildren } from "@/hooks/api/useGuardian";
import { queryFailure } from "@/lib/query-failure";

/**
 * Which child the guardian is currently looking at.
 *
 * Every screen in this portal is scoped to one student, and the choice has to
 * survive navigation between them - picking a child on the dashboard and then
 * opening Grades must not silently switch back to the first one. It is held
 * outside React (a tiny store rather than context) so the selection is shared
 * without threading a provider through the portal shell, and mirrored into
 * `sessionStorage` so a refresh keeps it.
 *
 * The id is validated against the API's own `/children` list on every read, so
 * a stale id from storage can never produce a 404 - an unknown one falls back
 * to the first child.
 */
const KEY = "smartedu.guardian.child";

let listeners: (() => void)[] = [];

function read(): number | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const id = raw === null ? NaN : Number(raw);
    return Number.isFinite(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}

function write(id: number) {
  try {
    sessionStorage.setItem(KEY, String(id));
  } catch {
    /* private mode; the selection just will not survive a refresh */
  }
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}

export function useSelectedChild() {
  const children = useChildren();
  const stored = useSyncExternalStore(subscribe, read, () => null);

  /* `?? []` only covers null and undefined. Every screen in this portal calls
     this hook, so anything else the endpoint might answer with - a wrapped
     object, a bare string, a malformed body - reached `.find` below and took
     the entire portal down to the error boundary rather than showing an empty
     state. The shape is checked, not assumed. */
  const list = Array.isArray(children.data) ? children.data : [];
  // The stored id only counts if it is still one of this guardian's children.
  const child =
    list.find((c) => c.studentId === stored) ?? list[0] ?? null;

  const select = useCallback((id: number) => write(id), []);

  /* Every per-child query is gated on `studentId`, so a failure to load the
     children list leaves them all switched off and the screens render their
     empty state - reporting "no data" for what is really a server error. The
     failure is handed back so each screen can say what actually happened. */
  return {
    children,
    childrenError: queryFailure(children),
    list,
    child,
    studentId: child?.studentId,
    select,
  };
}
