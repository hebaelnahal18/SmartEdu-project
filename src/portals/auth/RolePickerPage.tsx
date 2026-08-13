import { Link, useLocation } from "react-router-dom";
import { ROLE_LABEL } from "@/stores/auth";
import iconAdmin from "@/assets/auth/icon-admin.webp";
import iconParent from "@/assets/auth/icon-parent.svg";
import iconStudent from "@/assets/auth/icon-student.svg";
import iconTeacher from "@/assets/auth/icon-teacher.webp";
import illustration from "@/assets/auth/role-picker-illustration.webp";
import logo from "@/assets/auth/smartedu-logo.webp";
import { AuthShell } from "@/portals/auth/AuthShell";
import { PanelDecorations } from "@/portals/auth/PanelDecorations";
import {
  AUTH_ROLE_ORDER,
  AUTH_ROLES,
  type AuthRole,
} from "@/portals/auth/config";

/**
 * Choose a portal (frame `2412:1224`, "Desktop - 72").
 *
 * Renders through `AuthShell`, the layout every auth page shares. Everything
 * specific to this frame lives here: the card list, the logo crop, and the
 * artwork on its soft disc.
 */
const ROLE_ICON: Record<AuthRole, string> = {
  student: iconStudent,
  teacher: iconTeacher,
  admin: iconAdmin,
  parent: iconParent,
};

export default function RolePickerPage() {
  /* Whatever the guard refused travels with the visitor through the picker to
     the form, so signing in returns them to the page they asked for rather
     than dropping them on the portal home. */
  const { state } = useLocation();

  return (
    <AuthShell
      portal="auth-picker"
      circleClass="bg-[#1DBF90]/[0.83]"
      decorations={<PanelDecorations />}
      heading="تعلّم بمتعة"
      caption="تجربة تعليمية تفاعلية مصممة لكل طالب."
      illustration={
        <div className="relative w-full">
          {/* #D9D9D9 at 34%, the soft disc the artwork sits on. Sized off the
              image box so the two always travel together. */}
          <div
            aria-hidden
            className="absolute inset-0 rounded-[50%] bg-[#D9D9D9]/[0.34]"
          />
          <img
            src={illustration}
            alt=""
            className="relative w-full select-none"
          />
        </div>
      }
    >
      {/* The frame centres this column on x=386.5 of the 1440 artboard, not on
          the middle of the left half. `me-[52px]` is what shifts the centred
          column those 26px toward the start edge, landing it on 98..674. */}
      <div className="flex w-full max-w-[576px] min-w-0 flex-col items-center lg:me-[52px]">
        {/* 236x100 window onto the source image, cropped exactly as the frame
            crops it.

            The frame offsets this 15px from the column's centre while the
            heading, subtitle and all four cards share that centre. That is a
            stray nudge, not a composition, so it is centred with them. */}
        <div className="relative h-[64px] w-[151px] shrink-0 overflow-hidden tall:h-[100px] tall:w-[236px]">
          <img
            src={logo}
            alt="SmartEdu"
            className="absolute max-w-none"
            style={{
              width: "162.03%",
              height: "254.63%",
              left: "-34.3%",
              top: "-70.75%",
            }}
          />
        </div>

        {/* Line boxes are the frame's: 68px and 30px at `lg`, making the block
            98px tall. `whitespace-nowrap` only holds where there is room for
            it, so below `lg` the heading steps down and wraps. */}
        <div className="mt-[5px] flex w-full flex-col items-center">
          <h1 className="text-center text-[24px] leading-[34px] font-semibold text-balance text-black tall:text-[26px] tall:leading-[44px] lg:tall:text-[32px] lg:tall:leading-[68px] lg:text-nowrap">
            مرحبًا بك في SmartEdu👋
          </h1>
          <p className="text-center text-[16px] leading-[26px] text-[#969696] tall:text-[18px] tall:leading-[30px] lg:tall:text-[20px]">
            اختر بوابتك للمتابعة
          </p>
        </div>

        <ul className="mt-3 flex w-full flex-col gap-2.5 tall:mt-6 tall:gap-4">
          {AUTH_ROLE_ORDER.map((role) => {
            return (
              <li key={role}>
                {/* `rounded-md` is this project's 12px token, which is the
                    frame's radius - no arbitrary value needed. */}
                <Link
                  to={`/sign-in/${role}`}
                  state={state}
                  className="flex items-center gap-4 rounded-md bg-white px-4 py-3 drop-shadow-[0_4px_10px_rgba(0,0,0,0.05)] transition-[filter,background-color] hover:bg-neutral-50 hover:drop-shadow-[0_4px_14px_rgba(0,0,0,0.09)] focus-visible:ring-2 focus-visible:ring-ring outline-none tall:gap-6 tall:px-6 tall:py-4"
                >
                  <img
                    src={ROLE_ICON[role]}
                    alt=""
                    className="size-8 shrink-0 object-contain"
                  />
                  {/* `text-start` is the right-hand edge in Arabic, which is the
                      side the frame aligns both lines to. Line boxes are the
                      frame's 51px and 34px - not the global Arabic leading -
                      and are what make the card exactly 117px tall. */}
                  <span className="flex min-w-0 flex-1 flex-col text-start sm:w-[214px] sm:flex-none tall:w-[214px]">
                    <span className="text-[20px] leading-[32px] font-medium text-black tall:text-[24px] tall:leading-[51px]">
                      {ROLE_LABEL[role]}
                    </span>
                    <span className="text-[14px] leading-[22px] text-[#bfbfbf] tall:text-[16px] tall:leading-[34px]">
                      {AUTH_ROLES[role].pitch}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </AuthShell>
  );
}
