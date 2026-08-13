import { ErrorPage } from "@/pages/errors/ErrorPage";
import { PORTAL_CONFIG } from "@/components/layout/nav-config";
import { useAuth } from "@/stores/auth";

/**
 * 403, raised by `RequireRole` when a signed-in role opens another portal's
 * URL. The primary action goes to the role's OWN portal - the URL prefix here
 * names the one place the user cannot go, so the default derivation is
 * suppressed, quick links included.
 */
export default function ForbiddenPage() {
  const role = useAuth((s) => s.user?.role ?? null);
  const home = role ? PORTAL_CONFIG[role] : null;

  return (
    <ErrorPage
      code="403"
      title="غير مصرح بالوصول"
      description="حسابك الحالي لا يملك صلاحية الوصول إلى هذه الصفحة."
      hint="يمكنك العودة إلى بوابتك، أو تسجيل الخروج والدخول بحساب آخر."
      primaryTo={home ? `/${home.id}` : "/sign-in"}
      primaryLabel={
        home
          ? `العودة إلى ${home.subtitle}`
          : "الذهاب إلى تسجيل الدخول"
      }
      showQuickLinks={false}
    />
  );
}
