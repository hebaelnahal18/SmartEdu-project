import adminGreeting from "@/assets/auth/admin-greeting.webp";
import adminIllustration from "@/assets/auth/admin-illustration.webp";
import adminMark from "@/assets/auth/admin-mark.webp";
import parentGreeting from "@/assets/auth/parent-greeting.webp";
import parentIllustration from "@/assets/auth/parent-illustration.webp";
import parentMark from "@/assets/auth/parent-mark.webp";
import studentGreeting from "@/assets/auth/student-greeting.webp";
import studentIllustration from "@/assets/auth/student-illustration.webp";
import teacherGreeting from "@/assets/auth/teacher-greeting.webp";
import teacherIllustration from "@/assets/auth/teacher-illustration.webp";
import teacherMark from "@/assets/auth/teacher-mark.webp";
import studentMark from "@/assets/auth/student-mark.webp";
import type { IconName } from "@/components/icons";

/**
 * Auth, transcribed from the **Arabic** production frames.
 *
 * Every production frame - the role picker `2412:1224` and the four sign-ins
 * `2414:1083`, `2414:1131`, `2414:1132`, `2414:1133` - is Arabic and
 * right-to-left, like the rest of the product.
 *
 * The frames share one credential field, `رقم البطاقة`, across all four
 * roles rather than a per-role "Admin ID" / "Teacher ID". What actually varies
 * per role is the accent, the illustration panel's headline and its caption.
 */
export type AuthRole = "student" | "teacher" | "admin" | "parent";

export interface AuthRoleConfig {
  role: AuthRole;
  /** Mark above the form heading. */
  icon: IconName;
  /** Portal whose tokens theme this screen. */
  portal: string;
  /** Second line on the role picker's card. */
  pitch: string;
  /** Greeting artwork's alt text, and the shell's heading. */
  greeting: string;
  /** Caption under the illustration panel. */
  blurb: string;
  /** The sign-in form's own heading. */
  signInTitle: string;
  /**
   * Fill for the bleeding circle behind the illustration panel.
   *
   * All four take white panel copy, so these are the solid brand hues at the
   * same 83% the role picker uses - not the pale `-50` / `-100` tints, which
   * would leave white text unreadable.
   */
  circleClass: string;
  /** Panel copy colour: the pale circles need dark ink, the deep ones white. */
  panelTextClass: string;
  /**
   * Mark above the form heading, and the panel artwork.
   *
   * Only the student frame (`2414:1083`) has both exported so far; the other
   * three fall back to the icon tile and the placeholder disc, which occupy the
   * same box, so an export drops straight in.
   */
  markSrc?: string;
  illustrationSrc?: string;
  /** Greeting artwork above the illustration, as the sign-in frames draw it. */
  greetingSrc?: string;
  /** Submit fill, straight from the frame. */
  ctaClass: string;
  /** Panel caption colour, straight from the frame. */
  captionClass: string;
  /** Where a successful sign-in lands. */
  home: string;
}

export const AUTH_ROLES: Record<AuthRole, AuthRoleConfig> = {
  student: {
    role: "student",
    pitch: "التعلم وإنجاز الواجبات",
    greeting: "مرحبًا بعودتك، أيها الطالب !",
    blurb: "رحلتك للتعلم تبدأ من هنا",
    signInTitle: "تسجيل دخول الطالب",
    icon: "students",
    portal: "student",
    circleClass: "bg-[#7CB8FF]/[0.97]",
    panelTextClass: "text-brand-ink",
    markSrc: studentMark,
    illustrationSrc: studentIllustration,
    greetingSrc: studentGreeting,
    ctaClass: "bg-[#4a90e2]",
    captionClass: "text-[#444]",
    home: "/student",
  },
  teacher: {
    role: "teacher",
    pitch: "إدارة المواد والطلاب",
    greeting: "مرحبًا بعودتك، أيها المعلم !",
    blurb: "تابع طلابك وأدر صفوفك بكل سهولة",
    signInTitle: "تسجيل دخول المعلم",
    icon: "teachers",
    portal: "teacher",
    circleClass: "bg-[#F1E3FF]",
    panelTextClass: "text-brand-ink",
    markSrc: teacherMark,
    illustrationSrc: teacherIllustration,
    greetingSrc: teacherGreeting,
    ctaClass: "bg-[#cd9bff]",
    captionClass: "text-[#444]",
    home: "/teacher",
  },
  admin: {
    role: "admin",
    pitch: "إدارة النظام والصلاحيات",
    greeting: "مرحبًا بعودتك، مدير النظام !",
    blurb: "أدر المنصة وتابع سير العملية التعليمية.",
    signInTitle: "تسجيل دخول مدير النظام",
    icon: "shield",
    portal: "auth",
    circleClass: "bg-[#1B2F7A]",
    panelTextClass: "text-white",
    markSrc: adminMark,
    illustrationSrc: adminIllustration,
    greetingSrc: adminGreeting,
    ctaClass: "bg-[#0d1e68]",
    captionClass: "text-[#d9d9d9]",
    home: "/admin",
  },
  parent: {
    role: "parent",
    pitch: "متابعة الأداء والحضور",
    greeting: "مرحبًا بعودتك، ولي الأمر !",
    blurb: "تابع مستوى أبنائك الدراسي أولًا بأول.",
    signInTitle: "تسجيل دخول ولي الأمر",
    icon: "parents",
    portal: "parent",
    circleClass: "bg-[#FDEFF6]",
    panelTextClass: "text-brand-ink",
    markSrc: parentMark,
    illustrationSrc: parentIllustration,
    greetingSrc: parentGreeting,
    ctaClass: "bg-[#ff86c9]",
    captionClass: "text-[#444]",
    home: "/parent",
  },
};

/** Picker order, top to bottom, as `2412:1224` lists them. */
export const AUTH_ROLE_ORDER: AuthRole[] = [
  "student",
  "teacher",
  "admin",
  "parent",
];
