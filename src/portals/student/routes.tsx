import { lazy, Suspense } from "react";
import { PageTransition } from "@/components/motion/PageTransition";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
/** Eager, and a sibling of the shell route on purpose: an unknown URL inside
 * the portal renders the standalone error page immediately - no empty shell,
 * no stale tab title while a chunk loads. */
import NotFoundPage from "@/pages/errors/NotFoundPage";
import { StudentShell } from "@/portals/student/StudentShell";


const HomePage = lazy(() => import("@/portals/student/pages/HomePage"));
const ProfilePage = lazy(() => import("@/portals/student/pages/ProfilePage"));
const PathPage = lazy(() => import("@/portals/student/pages/PathPage"));
const GatePage = lazy(() => import("@/portals/student/pages/GatePage"));
const LessonPage = lazy(() => import("@/portals/student/pages/LessonPage"));
const LessonCompletePage = lazy(
  () => import("@/portals/student/pages/LessonCompletePage"),
);
const CoursesPage = lazy(() => import("@/portals/student/pages/CoursesPage"));
const CoursePage = lazy(() => import("@/portals/student/pages/CoursePage"));
const ReviewPage = lazy(() => import("@/portals/student/pages/ReviewPage"));
const WordListPage = lazy(() => import("@/portals/student/pages/WordListPage"));
const ReviewFlowPage = lazy(
  () => import("@/portals/student/pages/ReviewFlowPage"),
);
const MessagesPage = lazy(
  () => import("@/portals/student/pages/MessagesPage"),
);
const FinalExamPage = lazy(
  () => import("@/portals/student/pages/FinalExamPage"),
);
const LeaderboardPage = lazy(
  () => import("@/portals/student/pages/LeaderboardPage"),
);
const AssignmentDetailPage = lazy(
  () => import("@/portals/student/pages/AssignmentDetailPage"),
);
const SubjectAssignmentsPage = lazy(
  () => import("@/portals/student/pages/SubjectAssignmentsPage"),
);
const AssignmentsPage = lazy(
  () => import("@/portals/student/pages/AssignmentsPage"),
);
const SettingsPage = lazy(() => import("@/portals/student/pages/SettingsPage"));
const EditProfilePage = lazy(
  () => import("@/portals/student/pages/EditProfilePage"),
);

function StudentLayout() {
  return (
    <StudentShell>
      <PageTransition>
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </PageTransition>
    </StudentShell>
  );
}

function PageFallback() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4" aria-busy="true">
      <div className="bg-muted h-28 animate-pulse rounded-md" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-muted h-20 animate-pulse rounded-md" />
        ))}
      </div>
      <div className="bg-muted h-56 animate-pulse rounded-md" />
    </div>
  );
}

export function StudentRoutes() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route index element={<HomePage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="path" element={<PathPage />} />
        <Route path="path/:subjectId" element={<PathPage />} />
        <Route path="review" element={<ReviewPage />} />
        {/* Courses, then one course's content. Real routes rather than state on
            the review page, so back and forward move through the hierarchy the
            way the student walked it and a course can be linked to. */}
        <Route path="review/courses" element={<CoursesPage />} />
        <Route path="review/courses/:subjectId" element={<CoursePage />} />
        {/* The old "downloads" screen was this hierarchy collapsed into one
            page. Kept as a redirect so nothing that points at it dead-ends. */}
        <Route
          path="review/downloads"
          element={<Navigate to="/student/review/courses" replace />}
        />
        <Route path="review/lists/:listId" element={<WordListPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="assignments" element={<AssignmentsPage />} />
        <Route
          path="assignments/:subjectId"
          element={<SubjectAssignmentsPage />}
        />
        <Route
          path="assignments/:subjectId/:assignmentId"
          element={<AssignmentDetailPage />}
        />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="settings/profile" element={<EditProfilePage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
      </Route>

      {/* Outside StudentLayout: none of these frames draw a tab bar. The
          review deck is a full-screen flow carrying only the mark and one
          control, and the final exam has its own chrome. */}
      <Route
        path="review/cards"
        element={
          <Suspense fallback={null}>
            <ReviewFlowPage />
          </Suspense>
        }
      />
      <Route
        path="final"
        element={
          <Suspense fallback={null}>
            <FinalExamPage />
          </Suspense>
        }
      />

      {/* Each gate exists twice: named after a lesson, and bare.
          `gate/watch/:lessonId` is what the path and the course list link to -
          the gate has to be about the lesson that was actually tapped, and
          carrying the id in the URL is what survives a refresh and the back
          button. The bare form is kept because nothing in the API says which
          lesson a cold visit means, and it answers with `currentLesson`. */}
      {(["watch", "quiz", "review"] as const).map((kind) => (
        <Route key={kind} path={`gate/${kind}`}>
          <Route
            index
            element={
              <Suspense fallback={null}>
                <GatePage kind={kind} />
              </Suspense>
            }
          />
          <Route
            path=":lessonId"
            element={
              <Suspense fallback={null}>
                <GatePage kind={kind} />
              </Suspense>
            }
          />
        </Route>
      ))}

      <Route
        path="lesson/:lessonId"
        element={
          <Suspense fallback={null}>
            <LessonPage />
          </Suspense>
        }
      />
      <Route
        path="lesson/:lessonId/complete"
        element={
          <Suspense fallback={null}>
            <LessonCompletePage />
          </Suspense>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
