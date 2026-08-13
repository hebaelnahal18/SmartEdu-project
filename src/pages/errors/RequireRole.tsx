import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/stores/auth";
import type { Portal } from "@/components/layout/nav-config";
import ForbiddenPage from "@/pages/errors/ForbiddenPage";

/**
 * The route guard, now that sessions are real.
 *
 * - No session (or an expired one): send the visitor to sign in, remembering
 *   where they were headed so the form can return them there.
 * - Signed in as another role: render the 403 in place of the route tree
 *   rather than redirecting, so the URL still shows what was refused.
 */
export function RequireRole({
  portal,
  children,
}: {
  portal: Portal;
  children: React.ReactNode;
}) {
  const user = useAuth((s) => s.user);
  const isAuthenticated = useAuth((s) => s.isAuthenticated)();
  const location = useLocation();

  if (!isAuthenticated || !user) {
    return <Navigate to="/sign-in" replace state={{ from: location }} />;
  }

  if (user.role !== portal) return <ForbiddenPage />;

  return children;
}
