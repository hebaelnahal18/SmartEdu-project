import { lazy, Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { Outlet, Route, Routes, useLocation } from "react-router-dom";
/** Eager, and a sibling of the shell route on purpose: an unknown URL inside
 * the portal renders the standalone error page immediately - no empty shell,
 * no stale tab title while a chunk loads. */
import NotFoundPage from "@/pages/errors/NotFoundPage";
import { AppShell } from "@/components/layout/AppShell";
import { PORTAL_CONFIG } from "@/components/layout/nav-config";
import { ROLE_LABEL, useAuth } from "@/stores/auth";
import { useConversations } from "@/hooks/api/useShared";
import { useAdminNotifications } from "@/hooks/api/useAdmin";
import { useLogout } from "@/hooks/api/useAuth";


/**
 * Admin route group.
 *
 * Pages are lazy so each portal ships as its own chunk - the shared bundle is
 * already past 500 kB with Recharts and the table in it, and an admin should
 * not download the student portal to see a dashboard.
 */
const DashboardPage = lazy(() => import("@/portals/admin/pages/DashboardPage"));
const StudentsPage = lazy(() => import("@/portals/admin/pages/StudentsPage"));
const TeachersPage = lazy(() => import("@/portals/admin/pages/TeachersPage"));
const GuardiansPage = lazy(
  () => import("@/portals/admin/pages/GuardiansPage"),
);
const AnnouncementsPage = lazy(
  () => import("@/portals/admin/pages/AnnouncementsPage"),
);
const SettingsPage = lazy(() => import("@/portals/admin/pages/SettingsPage"));
const ReportsPage = lazy(() => import("@/portals/admin/pages/ReportsPage"));
const LessonsPage = lazy(() => import("@/portals/admin/pages/LessonsPage"));
const QuizzesPage = lazy(() => import("@/portals/admin/pages/QuizzesPage"));
const AssignmentsPage = lazy(
  () => import("@/portals/admin/pages/AssignmentsPage"),
);
const MessagesPage = lazy(() => import("@/portals/admin/pages/MessagesPage"));


function AdminLayout() {
  const location = useLocation();
  const config = PORTAL_CONFIG.admin;

  /* The signed-in account, so the topbar shows who is actually using it.
     `RequireRole` guarantees a session exists by the time this renders. */
  const account = useAuth((s) => s.user);
  const user = {
    name: account?.name ?? "",
    role: account?.role ? ROLE_LABEL[account.role] : config.subtitle,
  };

  /* These were the literals 4 and 2 - two badges asserting unread counts that
     nothing had counted. Both feeds are real and already reachable:
     `/api/Messages` reports `unreadCount` per conversation and
     `/api/AdminNotifications` reports `isRead` per notification. */
  const conversations = useConversations();
  const unreadMessages = (
    Array.isArray(conversations.data?.conversations)
      ? conversations.data.conversations
      : []
  ).reduce((total, conversation) => total + (conversation.unreadCount ?? 0), 0);

  const notifications = useAdminNotifications();
  const notificationRows = Array.isArray(notifications.data?.notifications)
    ? notifications.data.notifications
    : [];
  const unreadNotifications = notificationRows.filter((i) => !i.isRead).length;

  const messagePanel = (
    Array.isArray(conversations.data?.conversations)
      ? conversations.data.conversations
      : []
  )
    .slice(0, 6)
    .map((c) => ({
      id: c.conversationId,
      name: c.otherUser?.fullName ?? "",
      role: c.otherUser?.role ?? "",
      preview: c.lastMessage ?? "",
      time: c.lastMessageAtText ?? "",
      unread: c.unreadCount ?? 0,
    }));

  /* `/api/AdminNotifications` already ships a formatted `createdAtText` and a
     localised `typeText`, so neither is rebuilt here. */
  const notificationPanel = [...notificationRows]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 6)
    .map((i) => ({
      id: i.notificationId,
      message: i.message ?? "",
      meta: i.typeText || i.roleText || "",
      time: i.createdAtText ?? "",
      isRead: i.isRead,
    }));

  const signOut = useLogout();

  // Longest matching prefix wins, so /admin/students keeps its own title
  // rather than falling back to the dashboard entry at /admin.
  const active = [...config.nav]
    .sort((a, b) => b.to.length - a.to.length)
    .find(
      (item) =>
        location.pathname === item.to ||
        location.pathname.startsWith(`${item.to}/`),
    );

  return (
    <AppShell
      portal="admin"
      title={active ? active.label : config.subtitle}
      titleIcon={active?.icon ?? "home"}
      user={user}
      unreadMessages={unreadMessages}
      unreadNotifications={unreadNotifications}
      messages={messagePanel}
      notifications={notificationPanel}
      messagesTo="/admin/messages"
      settingsTo="/admin/settings"
      onSignOut={signOut}
    >
      <PageTransition>
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </PageTransition>
    </AppShell>
  );
}

/**
 * Skeleton, not a spinner, and never an empty screen: the shell is already
 * painted, so this only fills the content column while a chunk loads.
 */
function PageFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-muted h-32 animate-pulse rounded-md" />
        ))}
      </div>
      <div className="bg-muted h-72 animate-pulse rounded-md" />
    </div>
  );
}

export function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="teachers" element={<TeachersPage />} />
        <Route path="guardians" element={<GuardiansPage />} />
        <Route path="lessons" element={<LessonsPage />} />
        <Route path="quizzes" element={<QuizzesPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
