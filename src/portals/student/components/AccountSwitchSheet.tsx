import { useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useLogin } from "@/hooks/api/useAuth";

/**
 * Switching to another account (frame `2265:7451`).
 *
 * A bottom sheet over the settings list holding a sign-in form: the frame asks
 * for a username and a password rather than listing saved accounts.
 *
 * The frame runs off the bottom of the artboard before any submit control, so
 * the button is added here.
 *
 * It signs in for real, through the same `useLogin` the sign-in page uses: that
 * replaces the session, clears the previous account's cached data and lands on
 * the new account's own portal, which is what "switch account" means. The sheet
 * lives in the student settings, so it sends `student` - the redirect still
 * follows the role in the response, so an account that is not a student lands
 * where it belongs rather than in a portal it cannot use.
 */
export function AccountSwitchSheet({
  open,
  onOpenChange,
  returnFocusTo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const login = useLogin();

  const close = () => {
    onOpenChange(false);
    setUsername("");
    setPassword("");
    login.reset();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent
        placement="sheet"
        returnFocusTo={returnFocusTo}
        className="bg-brand-blue-100"
      >
        <DialogHeader className="items-center">
          <DialogTitle className="text-center">تبديل الى حساب اخر</DialogTitle>
        </DialogHeader>

        <form
          className="flex flex-col gap-3 p-6 pt-0"
          onSubmit={(event) => {
            event.preventDefault();
            login.mutate(
              {
                identifier: username.trim(),
                password,
                role: "student",
                /* Switching accounts on a shared device is the case "تذكرني"
                   exists to opt into, so this does not opt in on their
                   behalf: the new session lasts as long as the tab. */
                remember: false,
              },
              // `useLogin` navigates on success; the sheet only has to stop
              // being on screen behind the new portal.
              { onSuccess: close },
            );
          }}
        >
          <Field
            icon="students"
            type="text"
            value={username}
            onChange={setUsername}
            placeholder="اسم المستخدم"
            autoComplete="username"
          />
          <Field
            icon="lock"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="كلمة المرور"
            autoComplete="current-password"
          />

          {login.isError ? (
            <p role="alert" className="text-destructive text-sm">
              {login.error.message}
            </p>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="mt-1 w-full"
            disabled={!username.trim() || !password || login.isPending}
          >
            {login.isPending ? "جارٍ التبديل…" : "تبديل الحساب"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Field with its mark inside the inline-start edge, as the frame draws it. */
function Field({
  icon,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  icon: IconName;
  type: "text" | "password";
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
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
        aria-label={placeholder}
        autoComplete={autoComplete}
        className="bg-card border-transparent pe-12"
      />
    </div>
  );
}
