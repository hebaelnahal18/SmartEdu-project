/**
 * Per-route document metadata.
 *
 * SmartEdu is a single-page app, so the document head is set at runtime rather
 * than pre-rendered. That is enough for titles, canonicals and the robots
 * directive, which is what actually matters here: every portal route is a
 * signed-in view of one family's or one school's data, so the job of this file
 * is mostly to keep those routes **out** of search results while giving the
 * public entry points real, distinct metadata.
 *
 * Crawlers that do not execute JavaScript will only ever see the defaults in
 * `index.html`. Those defaults are deliberately the public ones.
 *
 * This module is also loaded by `vite.config.ts` to prerender those public
 * routes, so it stays free of `@/` path aliases and of anything that only
 * exists in a browser.
 */

export interface RouteMeta {
  title: string;
  description: string;
  /** Portal pages are private; only the entry points are indexable. */
  index: boolean;
}

interface ExactMeta {
  title: string;
  description: string;
  index: boolean;
}

/** Exact-match routes. Checked before the prefix table below. */
const EXACT: Record<string, ExactMeta> = {
  "/sign-in": {
    title: "تسجيل الدخول",
    description: "اختر بوابتك للدخول إلى منصة التعليم SmartEdu: الطالب أو المعلم أو ولي الأمر أو مدير النظام.",
    index: true,
  },
  "/sign-in/student": {
    title: "تسجيل دخول الطالب",
    description: "سجّل الدخول كطالب لمتابعة دروسك وواجباتك واختباراتك على منصة التعليم SmartEdu.",
    index: true,
  },
  "/sign-in/teacher": {
    title: "تسجيل دخول المعلم",
    description: "سجّل الدخول كمعلم لإدارة فصولك وواجباتك ومتابعة طلابك على منصة التعليم SmartEdu.",
    index: true,
  },
  "/sign-in/parent": {
    title: "تسجيل دخول ولي الأمر",
    description: "سجّل الدخول كولي أمر لمتابعة حضور أبنائك ودرجاتهم وواجباتهم على منصة التعليم SmartEdu.",
    index: true,
  },
  "/sign-in/admin": {
    title: "تسجيل دخول مدير النظام",
    description: "سجّل الدخول كمدير نظام لإدارة المنصة ومتابعة سير العملية التعليمية على منصة التعليم SmartEdu.",
    index: true,
  },
};

/**
 * Prefix table for the signed-in portals. Longest match wins, so
 * `/student/review/courses` picks up the courses entry rather than the review
 * one.
 */
const PREFIX: [string, string][] = [
  /* `/courses` and `/courses/{subjectId}` share one label: the second is one
     course's content and the id names nothing a title should carry. */
  ["/student/review/courses", "المساقات"],
  ["/student/review/downloads", "الدروس المحملة"],
  ["/student/review/lists", "قائمة الكلمات"],
  ["/student/review/cards", "مراجعة الكلمات"],
  ["/student/review", "المراجعة"],
  ["/student/assignments", "الواجبات"],
  ["/student/leaderboard", "لوحة الصدارة"],
  ["/student/messages", "الرسائل"],
  ["/student/settings/profile", "تعديل الملف الشخصي"],
  ["/student/settings", "الإعدادات"],
  ["/student/path", "مسار التعلم"],
  ["/student/lesson", "الدرس"],
  ["/student/gate", "بدء الدرس"],
  ["/student/final", "الاختبار النهائي"],
  ["/student/profile", "صفحة الطالب"],
  // Portal roots take the generic "home" label, not the portal's own name -
  // the name is already the second half of the title.
  ["/student", "الرئيسية"],

  ["/teacher/classes", "الفصول"],
  ["/teacher/students", "الطلاب"],
  ["/teacher/assignments", "الواجبات"],
  ["/teacher/messages", "الرسائل"],
  ["/teacher/schedule", "الجدول"],
  ["/teacher/announcements", "الإعلانات"],
  ["/teacher/settings", "الإعدادات"],
  ["/teacher", "الرئيسية"],

  ["/admin/students", "الطلاب"],
  ["/admin/teachers", "المعلمون"],
  ["/admin/guardians", "اولياء الامور"],
  ["/admin/lessons", "الدروس"],
  ["/admin/quizzes", "الكويزات"],
  ["/admin/assignments", "الواجبات"],
  ["/admin/reports", "التقارير"],
  ["/admin/messages", "الرسائل والاشعارات"],
  ["/admin/announcements", "الإعلانات"],
  ["/admin/settings", "الإعدادات"],
  ["/admin", "الرئيسية"],

  ["/parent/attendance", "الحضور"],
  ["/parent/grades", "الدرجات"],
  ["/parent/homework", "الواجبات"],
  ["/parent/tests", "الاختبارات"],
  ["/parent/messages", "الرسائل"],
  ["/parent/announcements", "الإعلانات"],
  ["/parent/settings", "الإعدادات"],
  ["/parent", "الرئيسية"],
];

const PORTAL_LABEL: Record<string, string> = {
  student: "بوابة الطالب",
  teacher: "بوابة المعلم",
  admin: "بوابة مدير النظام",
  parent: "بوابة ولي الأمر",
};

function normalise(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

function matchPrefix(path: string): [string, string] | undefined {
  return PREFIX.find(
    (entry) => path === entry[0] || path.startsWith(entry[0] + "/"),
  );
}

/**
 * The page's own name, without the portal suffix.
 *
 * Shared with the student shell, which needs a heading for screens whose Figma
 * frame draws a score bar instead of a title - the name has to come from one
 * place or the tab and the heading drift apart.
 */
export function resolveRouteLabel(pathname: string): string | null {
  const hit = matchPrefix(normalise(pathname));
  return hit ? hit[1] : null;
}

export function resolveRouteMeta(pathname: string): RouteMeta {
  const path = normalise(pathname);
  const suffix = "منصة التعليم SmartEdu";

  const exact = EXACT[path];
  if (exact) {
    return {
      title: `${exact.title} | ${suffix}`,
      description: exact.description,
      index: exact.index,
    };
  }

  const hit = matchPrefix(path);
  if (hit) {
    const portal = path.split("/")[1] ?? "";
    const portalKey = PORTAL_LABEL[portal];
    const area = portalKey ?? suffix;
    const page = hit[1];
    return {
      title: `${page} | ${area}`,
      // Private views: the description never leaks page contents, it only
      // says what the screen is for.
      description: `${page} داخل ${area} على منصة التعليم SmartEdu.`,
      index: false,
    };
  }

  if (path === "/") {
    return {
      title: "منصة التعليم SmartEdu",
      description: "منصة التعليم SmartEdu: بيئة تعليمية متكاملة تربط الطالب والمعلم وولي الأمر وإدارة المدرسة في مكان واحد.",
      index: true,
    };
  }

  // Anything else is the 404 page. The error page itself also stamps this
  // (it knows what actually rendered); this keeps the resolver honest for
  // paths that match no route at all, so an unknown URL is never indexable.
  return {
    title: `الصفحة غير موجودة | ${suffix}`,
    description: "الصفحة التي تحاول الوصول إليها غير موجودة على منصة التعليم SmartEdu.",
    index: false,
  };
}
