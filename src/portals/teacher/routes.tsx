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


const DashboardPage = lazy(
  () => import("@/portals/teacher/pages/DashboardPage"),
);
const ClassesPage = lazy(() => import("@/portals/teacher/pages/ClassesPage"));
const LessonsPage = lazy(() => import("@/portals/teacher/pages/LessonsPage"));
const StudentsPage = lazy(() => import("@/portals/teacher/pages/StudentsPage"));
const AssignmentsPage = lazy(
  () => import("@/portals/teacher/pages/AssignmentsPage"),
);
const QuizBuilderPage = lazy(
  () => import("@/portals/teacher/pages/QuizBuilderPage"),
);
const AnnouncementsPage = lazy(
  () => import("@/portals/teacher/pages/AnnouncementsPage"),
);
const MessagesPage = lazy(() => import("@/portals/teacher/pages/MessagesPage"));
const LessonAssetsPage = lazy(
  () => import("@/portals/teacher/pages/LessonAssetsPage"),
);
const StudentDetailPage = lazy(
  () => import("@/portals/teacher/pages/StudentDetailPage"),
);
const SchedulePage = lazy(() => import("@/portals/teacher/pages/SchedulePage"));
const SettingsPage = lazy(() => import("@/portals/teacher/pages/SettingsPage"));
const LessonDetailPage = lazy(
  () => import("@/portals/teacher/pages/LessonDetailPage"),
);

function TeacherLayout() {
  const location = useLocation();
  const config = PORTAL_CONFIG.teacher;

  /* The signed-in account, so the topbar shows who is actually using it.
     `RequireRole` guarantees a session exists by the time this renders. */
  const account = useAuth((s) => s.user);
  const user = {
    name: account?.name ?? "",
    role: account?.role ? ROLE_LABEL[account.role] : config.subtitle,
  };

  /* Both badges are read-outs summed from the real feeds: `/api/Messages`
     reports `unreadCount` per conversation, `/api/Notifications` reports
     `isRead` per notification. */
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

  const notificationPanel = [...notificationRows]
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 6)
    .map((i) => ({
      id: i.id,
      message: i.message ?? i.title ?? "",
      meta: i.notificationType ?? "",
      time: dateTimeAr(i.createdAt),
      isRead: i.isRead,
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
      portal="teacher"
      title={active ? active.label : config.subtitle}
      titleIcon={active?.icon ?? "home"}
      user={user}
      unreadMessages={unreadMessages}
      unreadNotifications={unreadNotifications}
      messages={messagePanel}
      notifications={notificationPanel}
      messagesTo="/teacher/messages"
      settingsTo="/teacher/settings"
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-muted h-48 animate-pulse rounded-md" />
        ))}
      </div>
      <div className="bg-muted h-64 animate-pulse rounded-md" />
    </div>
  );
}

export function TeacherRoutes() {
  return (
    <Routes>
      <Route element={<TeacherLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="classes" element={<ClassesPage />} />
        <Route path="classes/:classId" element={<LessonsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:studentId" element={<StudentDetailPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route path="classes/:classId/lesson" element={<LessonDetailPage />} />
        {/* With a lesson id the screens read that lesson; without one they
            fall back to the class's first, which is how the dashboard's
            "open class" cards enter. */}
        <Route
          path="classes/:classId/lesson/:lessonId"
          element={<LessonDetailPage />}
        />
        <Route path="classes/:classId/quiz" element={<QuizBuilderPage />} />
        <Route
          path="classes/:classId/quiz/:lessonId"
          element={<QuizBuilderPage />}
        />
        {/* Keyed by kind: both routes render the same component at the same
            position in the tree, so without a key React reconciles them as one
            instance and the search query carries over from videos to files. */}
        <Route
          path="classes/:classId/videos"
          element={<LessonAssetsPage key="videos" kind="videos" />}
        />
        <Route
          path="classes/:classId/videos/:lessonId"
          element={<LessonAssetsPage key="videos" kind="videos" />}
        />
        <Route
          path="classes/:classId/files"
          element={<LessonAssetsPage key="files" kind="files" />}
        />
        <Route
          path="classes/:classId/files/:lessonId"
          element={<LessonAssetsPage key="files" kind="files" />}
        />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
