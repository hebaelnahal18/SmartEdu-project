import { Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { lazyRoute } from "@/app/lazy-route";
import { DocumentMeta } from "@/lib/seo/DocumentMeta";
import { AppErrorBoundary } from "@/pages/errors/ErrorBoundary";
import { RequireRole } from "@/pages/errors/RequireRole";
import { RedirectIfSignedIn } from "@/pages/errors/RedirectIfSignedIn";
import NotFoundPage from "@/pages/errors/NotFoundPage";
import { PageTransition } from "@/components/motion/PageTransition";

const SignInPage = lazyRoute(() => import("@/portals/auth/SignInPage"));
const RolePickerPage = lazyRoute(() => import("@/portals/auth/RolePickerPage"));

/**
 * The four portals, each behind its own chunk.
 *
 * Every *page* was already lazy, but these four route modules were not - and a
 * route module pulls in its own shell, its nav config and its route table. So
 * the first load shipped all four portals' chrome to whoever arrived, when a
 * session can only ever be one of them. They are lazy for the same reason the
 * pages are.
 */
const AdminRoutes = lazyRoute(() =>
  import("@/portals/admin/routes").then((m) => ({ default: m.AdminRoutes })),
);
const ParentRoutes = lazyRoute(() =>
  import("@/portals/parent/routes").then((m) => ({ default: m.ParentRoutes })),
);
const TeacherRoutes = lazyRoute(() =>
  import("@/portals/teacher/routes").then((m) => ({ default: m.TeacherRoutes })),
);
const StudentRoutes = lazyRoute(() =>
  import("@/portals/student/routes").then((m) => ({ default: m.StudentRoutes })),
);

/**
 * Root router.
 *
 * Each portal owns its own route group and shell, wrapped in `RequireRole` so
 * a signed-in role cannot browse another role's portal (403). `NotFoundPage`
 * is imported eagerly, unlike every real page: it is a few KB, and lazy
 * loading it left the previous route's title in the tab while the chunk
 * fetched on a cold hit of an unknown URL.
 *
 * Auth sits outside the portals because it has no portal shell.
 */
export default function App() {
  return (
    <>
      {/* Title, description, canonical and the robots directive, keyed off the
          current route. Renders nothing. */}
      <DocumentMeta />
      <AppErrorBoundary>
        <Routes>
          <Route path="/" element={<Navigate to="/sign-in" replace />} />

          {(["admin", "teacher", "parent", "student"] as const).map((role) => (
            <Route
              key={role}
              path={`/sign-in/${role}`}
              element={
                <RedirectIfSignedIn>
                  <PageTransition>
                    <Suspense fallback={null}>
                      <SignInPage key={role} role={role} />
                    </Suspense>
                  </PageTransition>
                </RedirectIfSignedIn>
              }
            />
          ))}

          {/* 2412:1224 - choose a portal before signing in. */}
          <Route
            path="/sign-in"
            element={
              <RedirectIfSignedIn>
                <PageTransition>
                  <Suspense fallback={null}>
                    <RolePickerPage />
                  </Suspense>
                </PageTransition>
              </RedirectIfSignedIn>
            }
          />
          <Route
            path="/admin/*"
            element={
              <RequireRole portal="admin">
                <Suspense fallback={null}>
                  <AdminRoutes />
                </Suspense>
              </RequireRole>
            }
          />
          <Route
            path="/parent/*"
            element={
              <RequireRole portal="parent">
                <Suspense fallback={null}>
                  <ParentRoutes />
                </Suspense>
              </RequireRole>
            }
          />
          <Route
            path="/teacher/*"
            element={
              <RequireRole portal="teacher">
                <Suspense fallback={null}>
                  <TeacherRoutes />
                </Suspense>
              </RequireRole>
            }
          />
          <Route
            path="/student/*"
            element={
              <RequireRole portal="student">
                <Suspense fallback={null}>
                  <StudentRoutes />
                </Suspense>
              </RequireRole>
            }
          />

          {/* Everything else. Unknown URLs *inside* a portal prefix never
              reach this - each portal's own Routes carries the same
              catch-all. */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AppErrorBoundary>
    </>
  );
}
