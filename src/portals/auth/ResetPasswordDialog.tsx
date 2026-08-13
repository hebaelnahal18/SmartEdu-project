import { useState } from "react";
import { CodeInput } from "@/components/forms/CodeInput";
import { StepFlowDialog } from "@/components/forms/StepFlowDialog";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { AuthField } from "@/portals/auth/AuthField";
import { AUTH_ROLES, type AuthRole } from "@/portals/auth/config";
import {
  useForgotPassword,
  useResetPassword,
  useVerifyResetCode,
} from "@/hooks/api/useAuth";
import { maskEmail } from "@/lib/api-format";

/**
 * Three-step password reset, over the sign-in screen (12 frames:
 * `2414:1273`…`2414:1950`, four roles × three steps).
 *
 * The twelve frames are one flow. Only the accent changes between roles, and
 * the accent already comes from the `data-portal` the layout sets, so nothing
 * here is per-role except the code's destination.
 *
 * The shell and the five-box code field come from `StepFlowDialog` and
 * `CodeInput`, shared with the student settings stack.
 *
 * The step lives in state rather than the URL: the flow is modal and
 * sequential, and someone landing on step 3 from a bookmark would have no code
 * to verify.
 */
const CODE_LENGTH = 5;

export function ResetPasswordDialog({
  role,
  open,
  onOpenChange,
  returnFocusTo,
}: {
  role: AuthRole;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(false);

  /* One endpoint per step: request the code, verify it, then set the password.
     Each step only advances once its own call succeeds, so the flow can never
     get to "enter the code" for an address the server rejected. */
  const request = useForgotPassword();
  const verify = useVerifyResetCode();
  const reset = useResetPassword();
  const pending = [request, verify, reset][step];

  const close = () => {
    onOpenChange(false);
    // A half-finished attempt should not still be on screen the next time
    // someone opens the flow.
    setStep(0);
    setEmail("");
    setCode("");
    setPassword("");
    setRevealed(false);
    setDone(false);
    request.reset();
    verify.reset();
    reset.reset();
  };

  const steps = [
    {
      title: "إعادة تعيين كلمة المرور",
      description: "أدخل بريدك الإلكتروني لإرسال رمز التحقق.",
      cta: "متابعة",
      canContinue: /\S+@\S+\.\S+/.test(email),
      body: (
        <AuthField
          id="reset-email"
          variant="dialog"
          label="البريد الإلكتروني"
          placeholder="أدخل بريدك الإلكتروني"
          value={email}
          // Editing the field clears the refusal it caused; leaving it up
          // while the value changes makes it read as a permanent state.
          onChange={(next) => {
            request.reset();
            setEmail(next);
          }}
          type="email"
          leadingIcon="students"
          autoComplete="email"
        />
      ),
    },
    {
      title: "أدخل رمز التحقق",
      description: (
        <>
          أرسلنا رمز التحقق إلى{" "}
          <span dir="ltr" className="text-foreground font-medium">
            {maskEmail(email)}
          </span>
        </>
      ),
      cta: "تأكيد",
      canContinue: code.length === CODE_LENGTH,
      body: (
        <CodeInput
          value={code}
          onChange={(next) => {
            verify.reset();
            setCode(next);
          }}
          length={CODE_LENGTH}
          label="رمز التحقق"
        />
      ),
      aside: (
        <p className="text-muted-foreground text-sm">
          لم تستلم الرمز؟{" "}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-sm"
            disabled={request.isPending}
            onClick={() => request.mutate({ email })}
          >
            {request.isPending ? "جارٍ الإرسال…" : "إعادة إرسال الرمز"}
          </Button>
        </p>
      ),
    },
    {
      title: "إنشاء كلمة مرور جديدة",
      description: "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.",
      cta: "إعادة التعيين",
      canContinue: password.length >= 8,
      body: (
        <AuthField
          id="reset-password"
          variant="dialog"
          label="كلمة المرور"
          placeholder="ادخل كلمة المرور الجديدة"
          value={password}
          onChange={(next) => {
            reset.reset();
            setPassword(next);
          }}
          type={revealed ? "text" : "password"}
          leadingIcon="lock"
          autoComplete="new-password"
          trailing={
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-pressed={revealed}
              aria-label={revealed ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              className="hover:bg-muted absolute inset-y-0 end-[15px] my-auto flex size-8 items-center justify-center rounded-xs transition-colors"
            >
              <Icon name={revealed ? "close" : "view"} size={22} />
            </button>
          }
        />
      ),
    },
  ];

  const current = steps[step];

  return (
    <StepFlowDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      portal={AUTH_ROLES[role].portal}
      ctaClass={AUTH_ROLES[role].ctaClass}
      title={done ? "تم تغيير كلمة المرور" : current.title}
      description={
        done
          ? "يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة."
          : current.description
      }
      cta={done ? "تسجيل الدخول" : current.cta}
      canContinue={done || current.canContinue}
      busy={!done && pending.isPending}
      error={done ? undefined : (pending.error?.message ?? null)}
      aside={done ? undefined : current.aside}
      onBack={step > 0 && !done ? () => setStep(step - 1) : undefined}
      onContinue={() => {
        if (done) {
          close();
          return;
        }
        if (step === 0) {
          request.mutate({ email }, { onSuccess: () => setStep(1) });
          return;
        }
        if (step === 1) {
          verify.mutate({ email, code }, { onSuccess: () => setStep(2) });
          return;
        }
        reset.mutate(
          {
            email,
            code,
            newPassword: password,
            // The frame collects one password field, so the confirmation the
            // endpoint requires is that same value rather than a second box.
            confirmPassword: password,
          },
          { onSuccess: () => setDone(true) },
        );
      }}
      returnFocusTo={returnFocusTo}
    >
      {/* Only part of the dialog changes between steps, so the change is
          announced rather than happening silently. */}
      <p className="sr-only" aria-live="polite">
        {done
          ? "اكتملت إعادة التعيين"
          : `الخطوة ${step + 1} من ${steps.length}: ${current.title}`}
      </p>
      {done ? null : current.body}
    </StepFlowDialog>
  );
}

