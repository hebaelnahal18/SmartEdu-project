import { useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/api/interceptors/error";
import { EmptyState } from "@/components/data/EmptyState";
import { queryFailure } from "@/lib/query-failure";
import { cn } from "@/lib/utils";
import { useEntered } from "@/components/motion/useEntered";

/**
 * The three states every screen that loads data has to render.
 *
 * Written once so a failed request looks the same everywhere and no screen
 * forgets one of the branches. The `fallback` is the caller's own skeleton -
 * sized to the content it replaces - because only the caller knows the shape
 * of the box, and a generic spinner would collapse the layout and shift it
 * back when the data arrives.
 *
 * A 404 is treated as "no data yet" rather than as a failure: several of these
 * endpoints answer 404 for a student with nothing recorded, and that is an
 * empty state, not an error the user can act on.
 *
 * A query that is switched off - one waiting on an id the route has not
 * produced - reports `pending` for as long as it stays off, so pending is read
 * as "loading" only while something is actually in flight. Without that, a
 * screen whose id never arrives would sit on its skeleton forever.
 */
export function QueryBoundary<T>({
  query,
  fallback,
  empty,
  isEmpty,
  blockedBy,
  children,
  className,
}: {
  query: UseQueryResult<T, ApiError>;
  /** Skeleton matching the real content's footprint. */
  fallback: React.ReactNode;
  /** Shown when the request succeeded but there is nothing to display. */
  empty?: React.ReactNode;
  isEmpty?: (data: T) => boolean;
  /**
   * A failure in something this query depends on.
   *
   * A query gated on an id that never arrived stays switched off and would
   * otherwise render as "no data" - which is a lie when the reason the id is
   * missing is that its own request failed. Passing that failure here reports
   * it instead.
   */
  blockedBy?: ApiError | null;
  children: (data: T) => React.ReactNode;
  className?: string;
}) {

  const queryClient = useQueryClient();

  /**
   * Retry a fetch React Query has parked.
   *
   * A query in `fetchStatus: "paused"` is one whose retryer has been suspended.
   * `refetch()` does not restart it - it attaches to the same parked retryer
   * and returns a promise that never settles, so the button rendered, the
   * handler ran, no request was ever sent and the promise hung. A parent whose
   * connection blinked was left on a dead screen with a button that did
   * nothing; only a full page reload recovered it.
   *
   * `resetQueries` discards the parked retryer and starts the active query
   * again from scratch, which is the one call that actually releases it. The
   * predicate keeps it to the queries that are genuinely stuck, so pressing
   * retry never disturbs data that loaded correctly.
   */
  const retry = () => {
    void queryClient.resetQueries({
      predicate: (q) => q.state.fetchStatus === "paused",
    });
    void query.refetch();
  };

  // A prerequisite failed, so this query was never going to run.
  if (blockedBy) {
    return (
      <ErrorState
        message={blockedBy.message}
        onRetry={
          blockedBy.isTransient ? retry : undefined
        }
        className={className}
      />
    );
  }

  if (query.isPending) {
    // `fetchStatus: "idle"` while pending means the query is switched off.
    if (query.fetchStatus === "idle") {
      return <>{empty ?? <EmptyState message="لا توجد بيانات لعرضها" />}</>;
    }

    /* "paused" is React Query holding a retry back rather than running it.
       The screen would otherwise sit on a skeleton that never resolves, so it
       reports instead: the failure that caused the pause when there is one,
       and a connection notice when the request never got off the ground. */
    if (query.fetchStatus === "paused") {
      const reason = queryFailure(query);
      return (
        <ErrorState
          message={
            reason
              ? reason.message
              : "لا يوجد اتصال بالإنترنت. سيُستأنف التحميل عند عودة الاتصال."
          }
          onRetry={retry}
          className={className}
        />
      );
    }

    return (
      <div role="status" aria-busy="true" className={className}>
        <span className="sr-only">جارٍ التحميل…</span>
        {fallback}
      </div>
    );
  }

  if (query.isError) {
    const error = query.error;
    if (error.status === 404 && empty) return <>{empty}</>;

    return (
      <ErrorState
        message={error.message}
        onRetry={
          error.isTransient ? retry : undefined
        }
        className={className}
      />
    );
  }

  /* A 200 that carried no payload. The type says this cannot happen, but the
     API does answer `{"data": null}` - and every screen below reads straight
     into the object it is handed, so passing null through took the whole page
     down to the error boundary rather than showing an empty state. It is the
     same situation as a switched-off query: nothing to render. */
  if (query.data === null || query.data === undefined) {
    return <>{empty ?? <EmptyState message="لا توجد بيانات لعرضها" />}</>;
  }

  if (empty && isEmpty?.(query.data)) return <>{empty}</>;

  return <>{children(query.data)}</>;
}

/** The failure panel, also usable on its own for non-query errors. */
export function ErrorState({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  /* A failure usually replaces a skeleton, so it lands where the user is
     already looking. A short fade stops that swap reading as a flicker. */
  const entered = useEntered();

  return (
    <div
      role="alert"
      data-entered={entered ? "true" : "false"}
      className={cn(
        "se-enter text-muted-foreground flex flex-col items-center gap-3 py-12 text-center",
        className,
      )}
    >
      <Icon name="danger" size={28} className="text-destructive" />
      <p className="text-foreground text-base font-medium">{message}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          إعادة المحاولة
        </Button>
      ) : null}
    </div>
  );
}
