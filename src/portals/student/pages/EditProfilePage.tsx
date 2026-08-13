import { useRef, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  CredentialFlowDialog,
  type CredentialKind,
} from "@/portals/student/components/CredentialFlowDialog";
import { StudentPageHeader } from "@/portals/student/components/StudentPageHeader";
import { useStudentDashboard } from "@/hooks/api/useStudent";

/**
 * Edit profile (frame `2265:1340`).
 *
 * Two rows, each opening one of the credential flows. The frame draws each
 * row's mark at the inline-start edge with the label beside it and no trailing
 * chevron, which is the opposite of the settings list rows - so the two are not
 * the same component.
 */
const ROWS: { kind: CredentialKind; label: string; icon: IconName }[] = [
  { kind: "username", label: "تغيير اسم المستخدم", icon: "students" },
  { kind: "password", label: "تغيير كلمة المرور", icon: "lock" },
];

export default function StudentEditProfilePage() {
  /* Name and number come from the dashboard: there is no student profile
     endpoint in swagger.json, so this screen can show the account but not
     save changes to it. */
  const { data } = useStudentDashboard();
  const profile = data?.student;

  const [flow, setFlow] = useState<CredentialKind | null>(null);
  const [changed, setChanged] = useState<CredentialKind | null>(null);
  const triggers = useRef<Record<string, HTMLButtonElement | null>>({});
  const activeTrigger = useRef<HTMLButtonElement | null>(null);

  return (
    <div className="se-page flex flex-col gap-5">
      <StudentPageHeader
        title="تعديل الصفحة"
        backTo="/student/settings"
        backLabel="العودة للضبط"
      />

      <div className="flex flex-col items-center gap-3">
        <Avatar className="border-primary size-28 border-2">
          <AvatarFallback className="text-2xl">
            {(profile?.fullName ?? "").slice(0, 2)}
          </AvatarFallback>
        </Avatar>
        <p className="text-base font-bold">{(profile?.fullName ?? "")}</p>
      </div>

      <ul className="flex flex-col gap-3">
        {ROWS.map((row) => (
          <li key={row.kind}>
            <button
              type="button"
              ref={(el) => {
                triggers.current[row.kind] = el;
              }}
              onClick={() => {
                activeTrigger.current = triggers.current[row.kind];
                setFlow(row.kind);
              }}
              className="border-border bg-card hover:bg-muted flex w-full items-center gap-3 rounded-md border p-4 transition-colors focus-visible:ring-2 focus-visible:ring-ring outline-none"
            >
              <Icon name={row.icon} size={22} className="text-muted-foreground" />
              <span className="text-base font-medium">{row.label}</span>
            </button>
          </li>
        ))}
      </ul>

      {/* Confirmation lives on the page rather than in a toast: the dialog that
          did the work has already closed, so nothing else would say it worked. */}
      <p className="text-success text-sm" role="status">
        {changed === "username"
          ? "تم تغيير اسم المستخدم"
          : changed === "password"
            ? "تم تغيير كلمة المرور"
            : ""}
      </p>

      {flow ? (
        <CredentialFlowDialog
          kind={flow}
          open
          onOpenChange={(open) => {
            if (!open) setFlow(null);
          }}
          onDone={setChanged}
          returnFocusTo={activeTrigger}
        />
      ) : null}
    </div>
  );
}
