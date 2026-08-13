import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Icon } from "@/components/icons";
import { CroppedImage } from "@/components/CroppedImage";
import { Checkbox } from "@/components/ui/checkbox";
import { AuthField, AuthSubmit } from "@/portals/auth/AuthField";
import { AuthShell } from "@/portals/auth/AuthShell";
import { ResetPasswordDialog } from "@/portals/auth/ResetPasswordDialog";
import { useLogin } from "@/hooks/api/useAuth";
import { redirectTarget } from "@/portals/auth/redirect-target";
import { signInSchema, type SignInValues } from "@/portals/auth/sign-in.schema";
import { cn } from "@/lib/utils";
import {
  columnBox,
  markRow,
  panelBox,
  panelRun,
  SIGN_IN_FRAMES,
  type SignInFrame,
} from "@/portals/auth/frame-geometry";
import {
  AUTH_ROLES,
  type AuthRole,
  type AuthRoleConfig,
} from "@/portals/auth/config";

/**
 * Sign in (frames `2414:1083` student, `2414:1131` teacher, `2414:1132` admin,
 * `2414:1133` parent).
 *
 * All four frames are the same form; only the accent, the heading and the
 * artwork change, so they are one component with a config rather than four
 * screens. The credential field is `رقم البطاقة` for every role - the per-role
 * "Admin ID" / "Teacher ID" labels came from the English prototype, not from
 * these frames.
 *
 * Renders through `AuthShell`, the layout every auth page shares. Nothing about
 * the panel, the breakpoints or the container widths is set here.
 *
 * Values below are `2414:1083`'s own: a 508px column, 64px fields on a 14px
 * radius with a `#a9a9a9` hairline, 20px `#5f5f5f` labels 8px above them, 32px
 * between groups, and a 64px submit with 24px bold type.
 */
/**
 * The panel composed exactly as its own frame composes it: greeting artwork,
 * illustration and caption at fixed coordinates, not stacked.
 *
 * Coordinates come from `SIGN_IN_FRAMES`, one entry per role, because the
 * frames genuinely differ - the teacher artwork is a different size, in a
 * different place, cropped differently from the student's.
 *
 * Three elements, in the frame's own stacking order: greeting artwork at the
 * top, the illustration below it as the focus, then the caption. None of the
 * three boxes intersects another in any frame, and the shell scales the whole
 * composition uniformly, so the separation holds at every width. There are
 * no decorative marks on these frames - the dotted grid, star, rings and cloud
 * belong to the role picker (`2412:1187`) alone, and drawing them here put
 * artwork on top of artwork.
 */
function SignInPanel({
  config,
  frame,
}: {
  config: AuthRoleConfig;
  frame: SignInFrame;
}) {

  return (
    <div className="absolute inset-0">
      <CroppedImage
        src={config.greetingSrc}
        alt={config.greeting}
        box={panelBox(frame.greeting.rect)}
        crop={frame.greeting.crop}
        flipX={frame.greeting.flipX}
      />

      <CroppedImage
        src={config.illustrationSrc}
        box={panelBox(frame.illustration.rect)}
        crop={frame.illustration.crop}
        flipX={frame.illustration.flipX}
      />

      {/* 24px bold on 46px, and both scale with the stage.
          `24 / 720` and `46 / 720` of the panel's width, in `cqw`, so the line
          keeps the frame's proportions instead of staying 24px while its slot
          shrinks - which pushed it out of the panel entirely at 768. */}
      <p
        className={cn(
          "absolute font-bold whitespace-nowrap",
          config.captionClass,
        )}
        style={{
          ...panelRun(frame.caption),
          fontSize: "3.3333cqw",
          lineHeight: "6.3889cqw",
        }}
      >
        {config.blurb}
      </p>
    </div>
  );
}

export default function SignInPage({ role }: { role: AuthRole }) {
  const config = AUTH_ROLES[role];
  const frame = SIGN_IN_FRAMES[role];

  const [revealed, setRevealed] = useState(false);
  const [remember, setRemember] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const forgotRef = useRef<HTMLButtonElement | null>(null);

  /* Where the guard turned them away from, forwarded by the role picker. Only
     a same-origin path is accepted - anything else is somebody else's idea of
     where this form should land. */
  const location = useLocation();
  const from = redirectTarget(location.state);

  const login = useLogin();
  const { control, handleSubmit, formState } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { identifier: "", password: "" },
  });

  /**
   * One error line under the form, as the frame draws it: whichever of the
   * two client-side field errors fired first, otherwise the API's message.
   */
  const fieldError =
    formState.errors.identifier?.message ?? formState.errors.password?.message;

  const error = fieldError
    ? fieldError
    : login.error
      ? // 401 here is a wrong identifier/password, not an expired session, so
        // the interceptor's generic copy would mislead.
        login.error.status === 401
        ? "رقم البطاقة أو كلمة المرور غير صحيحة"
        : login.error.message
      : null;

  const submit = handleSubmit(async (values) => {
    // `AuthRole` and the store's `Role` are the same four slugs, so the
    // route's role passes straight through; the service maps it to the
    // PascalCase name Swagger's LoginDto wants.
    await login.mutateAsync({ ...values, role, remember, from }).catch(() => {
      // Surfaced through `login.error` above; the rejection is expected.
    });
  });

  /**
   * One request per attempt.
   *
   * Disabling the button is not enough: a second Enter, a double click and a
   * programmatic `requestSubmit` all re-enter this, and two of them in the same
   * tick would both still read `isPending === false` because that flag only
   * settles on the next render. The latch is a ref, so it flips synchronously -
   * and it is read here, in the event handler, rather than during render.
   */
  const inFlight = useRef(false);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (inFlight.current) {
      event.preventDefault();
      return;
    }
    inFlight.current = true;
    void submit(event).finally(() => {
      inFlight.current = false;
    });
  };

  return (
    <AuthShell
      portal={config.portal}
      circleClass={config.circleClass}
      panelTextClass={config.panelTextClass}
      captionClass={config.captionClass}
      heading={config.greeting}
      caption={config.blurb}
      panelContent={
        frame && config.greetingSrc && config.illustrationSrc ? (
          <SignInPanel config={config} frame={frame} />
        ) : undefined
      }
      illustration={
        /* Used only by the roles without a greeting export, which fall back to
           the shell's flow panel. Their illustration is still the frame's. */
        config.illustrationSrc ? (
          <img src={config.illustrationSrc} alt="" className="w-full select-none" />
        ) : (
          <div className="relative flex aspect-[475/366] w-full items-center justify-center">
            <div
              aria-hidden
              className="absolute inset-0 rounded-[50%] bg-white/15"
            />
            <Icon name={config.icon} size={72} className="relative" />
          </div>
        )
      }
    >
      {/* Each frame starts this column at its own x and y - 100/250 on the
          student, 100/238 on the teacher - where the shell's default lands it
          at 106/88. The offsets live here, not in the shell, so the role picker
          keeps its own placement. */}
      <div
        className="flex w-full max-w-[508px] min-w-0 flex-col lg:mt-[var(--mark-offset)] lg:ms-[12px]"
        style={
          frame
            ? // The shell already pads 88px at `lg`; this makes up the rest so
              // the mark's top lands on the frame's own y.
              ({
                "--mark-offset": `${frame.mark.rect.y - 88}px`,
              } as React.CSSProperties)
            : undefined
        }
      >
        {/* The mark is positioned, not centred - the teacher frame sits its own
            16px to the start side of the column's centre - and it is a crop
            window, not a fitted image. */}
        {config.markSrc && frame ? (
          <div
            className="relative shrink-0"
            style={markRow(frame.mark.rect, frame.column)}
          >
            <CroppedImage
              src={config.markSrc}
              box={columnBox(frame.mark.rect, frame.column)}
              crop={frame.mark.crop}
              flipX={frame.mark.flipX}
            />
          </div>
        ) : config.markSrc ? (
          <img
            src={config.markSrc}
            alt=""
            className="mx-auto h-[112px] w-[213px] shrink-0 object-contain"
          />
        ) : (
          <span className="bg-primary text-primary-foreground mx-auto flex size-16 items-center justify-center rounded-lg">
            <Icon name={config.icon} size={32} />
          </span>
        )}

        <div className="flex flex-col items-center text-center">
          <h1 className="text-[24px] leading-[34px] font-semibold text-balance text-black tall:text-[26px] tall:leading-[44px] lg:tall:text-[32px] lg:tall:leading-[68px] lg:text-nowrap">
            {config.signInTitle}
          </h1>
          <p className="text-[16px] leading-[28px] text-[#969696] tall:text-[18px] tall:leading-[42px] lg:tall:text-[20px]">
            سجّل الدخول للمتابعة
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5 tall:mt-8 tall:gap-8" noValidate>
          <Controller
            control={control}
            name="identifier"
            render={({ field }) => (
              <AuthField
                id="auth-id"
                label="رقم البطاقة"
                placeholder="ادخل رقم البطاقة"
                value={field.value}
                onChange={field.onChange}
                leadingIcon="students"
                autoComplete="username"
                invalid={Boolean(error)}
                describedBy="auth-error"
              />
            )}
          />

          <div className="flex flex-col gap-2">
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
              <AuthField
                id="auth-password"
                label="كلمة المرور"
                placeholder="ادخل كلمة المرور"
                value={field.value}
                onChange={field.onChange}
                type={revealed ? "text" : "password"}
                leadingIcon="lock"
                autoComplete="current-password"
                invalid={Boolean(error)}
                describedBy="auth-error"
                trailing={
                /* The reveal toggle reports what it will do next, and whether
                   the password is currently visible. It sits at the inline-end
                   edge - the left, in Arabic - as the frame draws it. */
                <button
                  type="button"
                  onClick={() => setRevealed((v) => !v)}
                  aria-pressed={revealed}
                  aria-label={
                    revealed ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                  }
                  className="hover:bg-muted absolute inset-y-0 end-[15px] my-auto flex size-8 items-center justify-center rounded-xs transition-colors"
                >
                  <Icon name={revealed ? "close" : "view"} size={22} />
                </button>
                }
              />
              )}
            />

            {/* `تذكرني` leads, so it renders at the inline-start edge - the
                right - with the reset link closing the row on the left, which
                is the frame's arrangement. Both sit in 42px line boxes, which
                is what makes the row `2414:1108`'s own 42px tall. */}
            <div className="flex items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-1 text-[16px] leading-[28px] text-[#737373] tall:text-[18px] tall:leading-[42px] lg:tall:text-[20px]">
                <Checkbox
                  checked={remember}
                  onCheckedChange={(v) => setRemember(Boolean(v))}
                  /* The wrapping label does not name this control: Radix
                     renders a `button role="checkbox"`, and the accessibility
                     tree reports it with no name at all. Screen readers
                     announced a bare "checkbox" here. */
                  aria-label="تذكرني"
                  className="size-5 rounded-[4px] border-[#737373]"
                />
                تذكرني
              </label>

              <button
                ref={forgotRef}
                type="button"
                onClick={() => setResetOpen(true)}
                className="text-[16px] leading-[28px] text-[#1684ff] hover:underline tall:text-[18px] tall:leading-[42px] lg:tall:text-[20px]"
              >
                نسيت كلمة المرور؟
              </button>
            </div>
          </div>

          {error ? (
            <p id="auth-error" role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}

          <AuthSubmit fillClass={config.ctaClass} disabled={login.isPending}>
            {login.isPending ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          </AuthSubmit>
        </form>

        <ResetPasswordDialog
          role={role}
          open={resetOpen}
          onOpenChange={setResetOpen}
          returnFocusTo={forgotRef}
        />
      </div>
    </AuthShell>
  );
}

