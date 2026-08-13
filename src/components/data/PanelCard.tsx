import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * The bordered panel that every dashboard block sits in: a title, an optional
 * "view all" link on the far end, and the content below.
 *
 * Header and footer are separate slots so panels line up across a row even when
 * their contents differ in height - the ragged-column problem shows up fast in
 * a dashboard grid otherwise.
 */
export function PanelCard({
  title,
  action,
  footer,
  className,
  bodyClassName,
  children,
}: {
  title: string;
  action?: { label: string; to: string };
  footer?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "border-border bg-card flex min-w-0 flex-col rounded-md border",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3 px-5 pt-5 pb-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action ? (
          <Link
            to={action.to}
            className="text-primary focus-visible:ring-ring flex shrink-0 items-center gap-1 rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
          >
            {action.label}
            {/* Trailing, and pointing the way the action travels: `chevronEnd`
                aims at the inline-end, so it reads `عرض الكل ←` in Arabic and
                `View all →` in English. `chevronStart` here aimed back at the
                label it followed. */}
            <Icon name="chevronEnd" size={14} />
          </Link>
        ) : null}
      </header>

      <div className={cn("min-h-0 flex-1 px-5 pb-5", bodyClassName)}>
        {children}
      </div>

      {footer ? <div className="px-5 pb-5">{footer}</div> : null}
    </section>
  );
}
