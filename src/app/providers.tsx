import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Direction } from "radix-ui";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/api/interceptors/error";
import "@/stores/auth"; // wires the token getter into the HTTP client
import { useClearCacheOnSignOut } from "@/hooks/api/useAuth";

/** Has to sit inside the provider to reach the query client. */
function SignOutCacheReset() {
  useClearCacheOnSignOut();
  return null;
}

/**
 * Application providers.
 *
 * The QueryClient is created in state rather than at module scope so it is not
 * shared between renders in tests or across a StrictMode double-mount.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            /* How long a result counts as fresh. Every navigation back to a
               screen inside this window is served from cache with no request,
               which is what keeps moving between tabs instant. */
            staleTime: 30_000,

            /* Coming back to the tab refetches, but only what has gone stale -
               `staleTime` above is what stops that being a request storm on
               every alt-tab. This was off, which meant a tab left open over
               lunch showed lunchtime's attendance and grades until something
               happened to invalidate them. */
            refetchOnWindowFocus: true,
            /* Default is `"online"`, which *pauses* a query whenever the
               browser reports no connection: the request is never attempted,
               no error is ever produced, and the screen sits on its skeleton
               indefinitely with nothing to tell the user why. Attempting
               anyway means a dropped connection arrives as an ordinary
               failure, and the error interceptor turns it into the Arabic
               "تعذر الاتصال بالخادم" the screens already render. */
            networkMode: "always",
            // Only transient failures are worth a second attempt: retrying a
            // 401 or a 404 just delays the error the user needs to see.
            retry: (failureCount, error) =>
              error instanceof ApiError
                ? error.isTransient && failureCount < 2
                : failureCount < 2,
          },
          // Same reasoning: a submit pressed on a flaky connection has to
          // report failure rather than spin until the tab is closed.
          mutations: { networkMode: "always" },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      {/* Renders nothing: drops every cached response when a session ends,
          including the ends nobody clicked (a 401, an expired token). */}
      <SignOutCacheReset />
      {/* The app is right-to-left throughout, and `index.html` says so on
          `<html dir>`. Radix does not read that attribute, so it needs the same
          value handed to it directly - without this, Select and Tabs invert
          their arrow-key navigation. */}
      <Direction.Provider dir="rtl">
        <TooltipProvider>{children}</TooltipProvider>
      </Direction.Provider>
    </QueryClientProvider>
  );
}
