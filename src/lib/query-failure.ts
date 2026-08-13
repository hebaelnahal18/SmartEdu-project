import type { UseQueryResult } from "@tanstack/react-query";
import { ApiError } from "@/api/interceptors/error";

/**
 * The failure a query is currently in, however it is holding it.
 *
 * A settled failure sits in `error`. A retry that React Query has *paused*
 * instead of running keeps the query at `pending` and parks the failure in
 * `failureReason`, where a screen checking only `isError` will never see it -
 * and the screen then renders as though the account were simply empty, or sits
 * on a skeleton that never resolves. Both states are the same thing to a user,
 * so both are reported the same way.
 *
 * Lives outside `QueryBoundary` so that file exports only components, which is
 * what keeps fast refresh working there.
 */
export function queryFailure<T>(
  query: UseQueryResult<T, ApiError>,
): ApiError | null {
  if (query.error) return query.error;
  if (query.fetchStatus === "paused" && query.failureReason instanceof ApiError)
    return query.failureReason;
  return null;
}
