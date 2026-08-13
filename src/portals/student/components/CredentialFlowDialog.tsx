import { useState } from "react";
import { CodeInput } from "@/components/forms/CodeInput";
import { StepFlowDialog } from "@/components/forms/StepFlowDialog";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useForgotPassword,
  useResetPassword,
  useVerifyResetCode,
} from "@/hooks/api/useAuth";
import { maskEmail } from "@/lib/api-format";

/**
 * Changing a username or a password from the edit-profile screen.
 *
 * Six frames, two flows, one component:
 *
 * - username `2265:7538` -> `2265:7561` -> `2265:7584`
 * - password `2265:7607` -> `2265:7630` -> `2265:7653`
 *
 * The two are the same three steps with different copy and a different final
 * field, so they are a config rather than two components, exactly as the three
 * gate screens are.
 *
 * Only the password flow reaches the API. `/api/Auth/forgot-password`,
 * `/verify-reset-code` and `/reset-password` are exactly these three steps, so
 * the password flow runs on them. There is no username equivalent: the only
 * route that writes `studentNumber` is the admin CRUD `PUT /api/Students/{id}`,
 * which takes a whole `StudentDto` and is not a self-service operation - so
 * that flow still ends locally and reports nothing to the server.
 */
export type CredentialKind = "username" | "password";

const CODE_LENGTH = 5;

const FLOWS: Record<
  CredentialKind,
  {
    introTitle: string;
    introDescription: string;
    finalTitle: string;
    finalDescription: string;
    finalPlaceholder: string;
    finalIcon: IconName;
    /** `password` masks the field; `text` leaves the new username readable. */
    finalType: "text" | "password";
    /** The frame states this rule in its own copy, so it is enforced. */
    minLength: number;
  }
> = {
  username: {
    introTitle: "اعادة تعيين اسم المستخدم",
    introDescription: "سنرسل لك كود اعادة تعيين اسم المستخدم لايميلك",
    finalTitle: "اختر اسم المستخدم جديدة",
    finalDescription: "تاكد بجعلها تحتوي على حروف كبيرة وصغيرة وارقام",
    finalPlaceholder: "اسم المستخدم الجديدة",
    finalIcon: "students",
    finalType: "text",
    minLength: 3,
  },
  password: {
    introTitle: "اعادة تعيين كلمة المرور",
    introDescription: "سنرسل لك كود اعادة تعيين كلمة المرور لايميلك",
    finalTitle: "اختر كلمة مرور جديدة",
    finalDescription: "تاكد بجعلها لا تقل عن 8 احرف",
    finalPlaceholder: "كلمة المرور الجديدة",
    finalIcon: "lock",
    finalType: "password",
    minLength: 8,
  },
};

export function CredentialFlowDialog({
  kind,
  open,
  onOpenChange,
  onDone,
  returnFocusTo,
}: {
  kind: CredentialKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Fired once the third step is submitted. */
  onDone: (kind: CredentialKind) => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const flow = FLOWS[kind];
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [value, setValue] = useState("");

  const wired = kind === "password";
  const request = useForgotPassword();
  const verify = useVerifyResetCode();
  const reset = useResetPassword();
  const pending = [request, verify, reset][step];

  const close = () => {
    onOpenChange(false);
    // Reset once dismissed, so reopening starts at step one rather than
    // wherever the user abandoned the flow.
    setStep(0);
    setEmail("");
    setCode("");
    setValue("");
    request.reset();
    verify.reset();
    reset.reset();
  };

  const steps = [
    {
      title: flow.introTitle,
      description: flow.introDescription,
      cta: "استمر",
      canContinue: /\S+@\S+\.\S+/.test(email),
      body: (
        <IconField
          icon="students"
          type="email"
          value={email}
          onChange={(next) => {
            request.reset();
            setEmail(next);
          }}
          placeholder="ادخل ايميلك"
          label="البريد الإلكتروني"
        />
      ),
    },
    {
      title: "ادخل الكود الذي ارسلناه لك",
      description: (
        <>
          {"ارسلنا لك الكود على"}{" "}
          <span dir="ltr" className="text-foreground font-medium">
            {maskEmail(email)}
          </span>
        </>
      ),
      cta: "استمر",
      canContinue: code.length === CODE_LENGTH,
      body: (
        <CodeInput
          value={code}
          onChange={(next) => {
            verify.reset();
            setCode(next);
          }}
          length={CODE_LENGTH}
          label="كود التحقق"
        />
      ),
      aside: (
        <p className="text-muted-foreground text-sm">
          {"لم استلم الكود ؟"}{" "}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-sm"
            disabled={!wired || request.isPending}
            onClick={() => request.mutate({ email })}
          >
            {request.isPending ? "جارٍ الإرسال..." : "ارسله مرة اخرى"}
          </Button>
        </p>
      ),
    },
    {
      title: flow.finalTitle,
      description: flow.finalDescription,
      cta: "اعادة تعيين",
      canContinue: value.trim().length >= flow.minLength,
      body: (
        <IconField
          icon={flow.finalIcon}
          type={flow.finalType}
          value={value}
          onChange={(next) => {
            reset.reset();
            setValue(next);
          }}
          placeholder={flow.finalPlaceholder}
          label={flow.finalPlaceholder}
        />
      ),
    },
  ];

  const current = steps[step];

  return (
    <StepFlowDialog
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title={current.title}
      description={current.description}
      cta={current.cta}
      canContinue={current.canContinue}
      busy={wired && pending.isPending}
      error={wired ? (pending.error?.message ?? null) : null}
      aside={current.aside}
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      onContinue={() => {
        const finish = () => {
          onDone(kind);
          close();
        };

        if (!wired) {
          // The username flow has no endpoint behind it, so it only walks its
          // own steps.
          if (step < steps.length - 1) setStep(step + 1);
          else finish();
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
            newPassword: value,
            // One field in the frame, so the confirmation the endpoint wants is
            // that same value rather than a second box.
            confirmPassword: value,
          },
          { onSuccess: finish },
        );
      }}
      returnFocusTo={returnFocusTo}
    >
      {current.body}
    </StepFlowDialog>
  );
}

/**
 * A field with its mark inside the leading edge, as the frames draw it.
 *
 * The icon is decorative - the placeholder and the `aria-label` both name the
 * field - so it stays out of the accessibility tree rather than repeating the
 * label as an image.
 */
function IconField({
  icon,
  type,
  value,
  onChange,
  placeholder,
  label,
}: {
  icon: IconName;
  type: "text" | "email" | "password";
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="relative">
      <Icon
        name={icon}
        size={20}
        className="text-muted-foreground pointer-events-none absolute inset-y-0 end-4 my-auto"
      />
      <Input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="pe-12 text-center"
      />
    </div>
  );
}
