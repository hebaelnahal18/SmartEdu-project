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
import { useConversations, useNotifications } from "@/hooks/api/useShared";
import { useLogout } from "@/hooks/api/useAuth";
import { dateTimeAr } from "@/lib/api-format";


const DashboardPage = lazy(() => import("@/portals/parent/pages/DashboardPage"));
const GradesPage = lazy(() => import("@/portals/parent/pages/GradesPage"));
const AttendancePage = lazy(
  () => import("@/portals/parent/pages/AttendancePage"),
);
const HomeworkPage = lazy(() => import("@/portals/parent/pages/HomeworkPage"));
const TestsPage = lazy(() => import("@/portals/parent/pages/TestsPage"));
const AnnouncementsPage = lazy(
  () => import("@/portals/parent/pages/AnnouncementsPage"),
);
const MessagesPage = lazy(() => import("@/portals/parent/pages/MessagesPage"));
const SettingsPage = lazy(() => import("@/portals/parent/pages/SettingsPage"));

/** Signed-in user. Replaced by the auth store once sign-in lands. */

function ParentLayout() {
  const location = useLocation();
  const config = PORTAL_CONFIG.parent;

  /* The signed-in account, so the topbar shows who is actually using it.
     `RequireRole` guarantees a session exists by the time this renders. */
  const account = useAuth((s) => s.user);
  const user = {
    name: account?.name ?? "",
    role: account?.role ? ROLE_LABEL[account.role] : config.subtitle,
  };

  /* These were the literals 2 and 1. `/api/Messages` reports a real
     `unreadCount` per conversation, so the mail badge is summed from it.

     The bell was then left at its 0 default on the grounds that this portal has
     no notifications screen for a badge to lead to - but `/api/Notifications`
     is readable by a guardian and was simply never called, so the count was
     hard-coded rather than absent. Both badges are read-outs, not controls, so
     reporting the real figure is the honest version whether or not there is a
     screen behind it. */
  const conversations = useConversations();
  const unreadMessages = (
    Array.isArray(conversations.data?.conversations)
      ? conversations.data.conversations
      : []
  ).reduce((total, conversation) => total + (conversation.unreadCount ?? 0), 0);

  const notifications = useNotifications();
  const notificationRows = Array.isArray(notifications.data)
    ? notifications.data
    : [];
  const unreadNotifications = notificationRows.filter(
    (item) => !item.isRead,
  ).length;

  /* Newest first, and only the head of each feed: the panels are a preview,
     with the badge still reporting the server's full unread total. */
  const messagePanel = (
    Array.isArray(conversations.data?.conversations)
      ? conversations.data.conversations
      : []
  )
    .slice(0, 6)
    .map((conversation) => ({
      id: conversation.conversationId,
      name: conversation.otherUser?.fullName ?? "",
      role: conversation.otherUser?.role ?? "",
      preview: conversation.lastMessage ?? "",
      time: conversation.lastMessageAtText ?? "",
      unread: conversation.unreadCount ?? 0,
    }));

  const notificationPanel = [...notificationRows]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      message: item.message ?? item.title ?? "",
      meta: item.notificationType ?? "",
      time: dateTimeAr(item.createdAt),
      isRead: item.isRead,
    }));

  const signOut = useLogout();

  const active = [...config.nav]
    .sort((a, b) => b.to.length - a.to.length)
    .find(
      (item) =>
        location.pathname === item.to ||
        location.pathname.startsWith(`${item.to}/`),
    );

  return (
    <AppShell
      portal="parent"
      title={active ? active.label : config.subtitle}
      titleIcon={active?.icon ?? "home"}
      user={user}
      unreadMessages={unreadMessages}
      unreadNotifications={unreadNotifications}
      messages={messagePanel}
      notifications={notificationPanel}
      messagesTo="/parent/messages"
      settingsTo="/parent/settings"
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

function PageFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <div className="bg-muted h-28 animate-pulse rounded-md" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-muted h-28 animate-pulse rounded-md" />
        ))}
      </div>
      <div className="bg-muted h-72 animate-pulse rounded-md" />
    </div>
  );
}

export function ParentRoutes() {
  return (
    <Routes>
      <Route element={<ParentLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="grades" element={<GradesPage />} />
        <Route path="homework" element={<HomeworkPage />} />
        <Route path="tests" element={<TestsPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
