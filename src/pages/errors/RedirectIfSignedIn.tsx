import { Navigate } from "react-router-dom";
import { HOME_BY_ROLE, useAuth } from "@/stores/auth";

/**
 * Keeps a live session off the auth screens.
 *
 * Without this a signed-in visitor who navigates back to `/sign-in` is offered
 * a form they do not need, and signing in again from it fires a second login
 * for an account already in the store. They go to their own portal instead.
 *
 * This cannot loop with `RequireRole`: that guard sends people here only when
 * `isAuthenticated()` is false, and this one sends them away only when it is
 * true, so no visitor ever satisfies both.
 */
export function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  const user = useAuth((s) => s.user);
  const isAuthenticated = useAuth((s) => s.isAuthenticated)();

  if (isAuthenticated && user) {
    return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  }

  return children;
}
