import type { IconName } from "@/components/icons";

export type Portal = "admin" | "teacher" | "parent" | "student";

export interface NavItem {
  /** Route path, relative to the portal root. */
  to: string;
  label: string;
  icon: IconName;
  /** Optional unread/pending count rendered as a badge. */
  badge?: number;
}

export interface PortalConfig {
  id: Portal;
  /** Product name shown in the sidebar lockup. */
  title: string;
  /** Second line of the lockup, naming the portal. */
  subtitle: string;
  nav: NavItem[];
}

/**
 * Navigation per portal, transcribed from the Figma sidebars.
 *
 * Order matters and is not alphabetical - it follows the file. Screens should
 * never build their own nav; they read from here so a route added in one place
 * appears in the right portal only.
 */
export const PORTAL_CONFIG: Record<Portal, PortalConfig> = {
  admin: {
    id: "admin",
    title: "منصة التعليم",
    subtitle: "لوحة تحكم الأدمن",
    nav: [
      { to: "/admin", label: "لوحة التحكم", icon: "dashboard" },
      { to: "/admin/teachers", label: "المعلمون", icon: "teachers" },
      { to: "/admin/students", label: "الطلاب", icon: "students" },
      { to: "/admin/guardians", label: "اولياء الامور", icon: "parents" },
      { to: "/admin/lessons", label: "الدروس", icon: "lessons" },
      { to: "/admin/assignments", label: "الواجبات", icon: "assignments" },
      { to: "/admin/quizzes", label: "الكويزات", icon: "quizzes" },
      {
        to: "/admin/messages",
        label: "الرسائل والاشعارات",
        icon: "messages",
      },
      { to: "/admin/reports", label: "التقارير", icon: "reports" },
      { to: "/admin/announcements", label: "الاعلانات", icon: "announcements" },
      { to: "/admin/settings", label: "الاعدادات", icon: "settings" },
    ],
  },

  teacher: {
    id: "teacher",
    title: "منصة التعليم",
    subtitle: "بوابة المعلم",
    nav: [
      { to: "/teacher", label: "لوحة التحكم", icon: "dashboard" },
      { to: "/teacher/classes", label: "الفصول", icon: "classes" },
      { to: "/teacher/students", label: "الطلاب", icon: "students" },
      { to: "/teacher/assignments", label: "الواجبات", icon: "assignments" },
      { to: "/teacher/messages", label: "الرسائل", icon: "messages" },
      { to: "/teacher/schedule", label: "الجدول", icon: "schedule" },
      {
        to: "/teacher/announcements",
        label: "الاعلانات",
        icon: "announcements",
      },
      { to: "/teacher/settings", label: "الاعدادات", icon: "settings" },
    ],
  },

  parent: {
    id: "parent",
    title: "منصة التعليم",
    subtitle: "لوحة ولي الأمر",
    nav: [
      { to: "/parent", label: "الرئيسية", icon: "home" },
      { to: "/parent/attendance", label: "الحضور", icon: "attendance" },
      { to: "/parent/grades", label: "الدرجات", icon: "grades" },
      { to: "/parent/tests", label: "الاختبارات", icon: "quizzes" },
      { to: "/parent/homework", label: "الواجبات", icon: "assignments" },
      { to: "/parent/messages", label: "الرسائل", icon: "messages" },
      /* No `التقويم` entry: it pointed at `/parent/calendar`, which has no
         route, so the sidebar dropped the parent onto the 404 page. There is
         no guardian-facing schedule endpoint either - `/api/Schedules/*` is
         keyed by class or teacher - so the link is removed rather than left
         pointing at nothing. The dashboard already shows the exam schedule the
         guardian API does return. */
      {
        to: "/parent/announcements",
        label: "الاعلانات",
        icon: "announcements",
      },
      { to: "/parent/settings", label: "الاعدادات", icon: "settings" },
    ],
  },

  /**
   * The student portal does not use a sidebar - it has a four-tab bottom bar.
   * The nav is declared here so the tab bar reads from the same source.
   */
  student: {
    id: "student",
    title: "منصة التعليم",
    subtitle: "بوابة الطالب",
    /**
     * Order matters visually: the tab bar renders these in DOM order, which in
     * RTL puts the first entry at the right edge. The file shows لوحة الصدارة
     * on the right and تعلم on the left, so the list reads in that order even
     * though تعلم is the index route.
     */
    nav: [
      { to: "/student/leaderboard", label: "لوحة الصدارة", icon: "leaderboard" },
      {
        to: "/student/assignments",
        label: "الواجبات",
        icon: "assignments",
      },
      { to: "/student/review", label: "مراجعة", icon: "quizzes" },
      { to: "/student", label: "تعلم", icon: "lessons" },
    ],
  },
};
