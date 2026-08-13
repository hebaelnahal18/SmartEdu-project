import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { AccountSwitchSheet } from "@/portals/student/components/AccountSwitchSheet";
import { useStudentDashboard } from "@/hooks/api/useStudent";
import { useLogout } from "@/hooks/api/useAuth";

/**
 * Student settings (frames `2264:1286`, `2265:7451`).
 *
 * A flat list of rows, each either a link, a toggle or an action - so each row
 * renders as the element it actually is rather than a div that looks tappable.
 *
 * RTL note: the frame puts each row's **label** at the inline-start edge (the
 * right) and its chevron, toggle or value at the inline-end edge (the left).
 * Because the first child renders on the right, the label comes first.
 */
export default function StudentSettingsPage() {
  /* Name and number come from the dashboard: there is no student profile
     endpoint in swagger.json, so this screen can show the account but not
     save changes to it. */
  const { data } = useStudentDashboard();
  const profile = data?.student;

  const logout = useLogout();
  const [notifications, setNotifications] = useState(true);
  const [switching, setSwitching] = useState(false);
  const switchTrigger = useRef<HTMLButtonElement>(null);

  return (
    <div className="se-page flex flex-col gap-3">
      <section className="border-border bg-card flex items-center gap-3 rounded-md border p-4">
        <Avatar className="size-12">
          <AvatarFallback>{(profile?.fullName ?? "").slice(0, 2)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="text-base font-bold">{(profile?.fullName ?? "")}</p>
          <p
            dir="ltr"
            className="text-muted-foreground text-start text-sm tabular-nums"
          >
            {(profile?.studentNumber ?? "")}
          </p>
        </div>
      </section>

      <Row to="/student/settings/profile" label="تعديل الصفحة" />

      <div className="border-border bg-card flex items-center justify-between gap-3 rounded-md border p-4">
        <span className="text-base font-medium">سماح بالاشعارات</span>
        <Switch
          checked={notifications}
          onCheckedChange={setNotifications}
          aria-label="سماح بالاشعارات"
        />
      </div>

      <Row
        ref={switchTrigger}
        label="تبديل الحساب"
        onClick={() => setSwitching(true)}
        trailingAvatar={(profile?.fullName ?? "")}
      />

      <Row label="الموقع الجغرافي" noChevron />

      <button
        type="button"
        onClick={logout}
        className="border-border bg-card text-destructive hover:bg-destructive/5 rounded-md border p-4 text-center text-base font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring outline-none"
      >
        خروج
      </button>

      <AccountSwitchSheet
        open={switching}
        onOpenChange={setSwitching}
        returnFocusTo={switchTrigger}
      />
    </div>
  );
}

function Row({
  ref,
  to,
  label,
  onClick,
  trailing,
  trailingAvatar,
  noChevron,
}: {
  ref?: React.Ref<HTMLButtonElement>;
  to?: string;
  label: string;
  onClick?: () => void;
  trailing?: string;
  trailingAvatar?: string;
  /** `الموقع الجغرافي` carries no chevron in the frame - it leads nowhere. */
  noChevron?: boolean;
}) {
  const inner = (
    <>
      <span className="text-base font-medium">{label}</span>

      <span className="flex items-center gap-2">
        {trailing ? (
          <span className="text-muted-foreground text-sm">{trailing}</span>
        ) : null}
        {trailingAvatar ? (
          <Avatar className="size-7">
            <AvatarFallback className="text-2xs">
              {trailingAvatar.slice(0, 2)}
            </AvatarFallback>
          </Avatar>
        ) : null}
        {noChevron ? null : (
          <Icon name="chevronEnd" size={18} className="text-muted-foreground" />
        )}
      </span>
    </>
  );

  const className =
    "border-border bg-card hover:bg-muted flex items-center justify-between gap-3 rounded-md border p-4 transition-colors focus-visible:ring-2 focus-visible:ring-ring outline-none";

  return to ? (
    <Link to={to} className={className}>
      {inner}
    </Link>
  ) : (
    <button ref={ref} type="button" onClick={onClick} className={className}>
      {inner}
    </button>
  );
}
