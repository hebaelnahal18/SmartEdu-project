import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";

/**
 * Breadcrumb plus back link that opens every teacher sub-screen.
 *
 * The back arrow uses the logical `arrowEnd` name, so it points the correct way
 * in both directions instead of being hardcoded for Arabic.
 */
export function PageIntro({
  crumb,
  backTo = "/teacher",
  backLabel,
}: {
  crumb: string;
  backTo?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="مسار التنقل" className="text-muted-foreground text-sm">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/teacher" className="hover:text-foreground focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2">
              الرئيسية
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="text-foreground">
            {crumb}
          </li>
        </ol>
      </nav>

      <Link
        to={backTo}
        className="text-primary focus-visible:ring-ring flex items-center gap-2 self-start rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
      >
        {/* Leading, and pointing back the way it goes: `arrowStart` aims at the
            inline-start, which is the right in Arabic and the left in English.
            `arrowEnd` here pointed forward on a control that goes back. */}
        <Icon name="arrowStart" size={16} />
        {backLabel}
      </Link>
    </div>
  );
}
