import { NavLink } from "react-router-dom";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/layout/Logo";
import { useLogout } from "@/hooks/api/useAuth";
import { cn } from "@/lib/utils";
import type { PortalConfig } from "@/components/layout/nav-config";

/**
 * The portal rail.
 *
 * It renders on the inline-start edge, which in RTL puts it on the right,
 * matching the design. Nothing here says "right": the rail is placed with
 * logical properties, so the document direction is what positions it.
 *
 * The rail is an inset panel rather than a full-bleed band, with margin on all
 * sides - that gap is what makes it read as a detached object in the file.
 */
export function SidebarNav({
  config,
  onNavigate,
  className,
}: {
  config: PortalConfig;
  /** Called after a link is followed, so the mobile drawer can close itself. */
  onNavigate?: () => void;
  className?: string;
}) {
  const isDarkRail = config.id === "admin";
  const logout = useLogout();

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className={cn(
        /* No h-full here: the shell sets only min-height, so a percentage
           height would resolve to auto and collapse the rail to its content.
           Flex `align-items: stretch` fills the row correctly instead. */
        "bg-sidebar text-sidebar-foreground flex w-(--spacing-sidebar) shrink-0 flex-col rounded-lg",
        className,
      )}
    >
      <div className="flex items-center gap-3 px-5 pt-6 pb-5">
        <Logo className="size-11 shrink-0" />
        <div className="min-w-0">
          <p className="truncate text-base font-semibold">{config.title}</p>
          <p
            className={cn(
              "truncate text-xs",
              isDarkRail ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {config.subtitle}
          </p>
        </div>
      </div>

      <div className="bg-sidebar-border mx-5 h-px" />

      <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
        {config.nav.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.to.split("/").length === 2}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "se-press flex items-center gap-3 rounded-sm px-3 py-2.5 text-base font-medium",
                  "focus-visible:ring-sidebar-ring outline-none focus-visible:ring-2",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : isDarkRail
                      ? "hover:bg-white/10"
                      : "hover:bg-black/5",
                )
              }
            >
              <Icon name={item.icon} size={22} />
              <span className="truncate">{item.label}</span>
              {item.badge ? (
                <span className="bg-destructive text-destructive-foreground ms-auto rounded-full px-2 py-0.5 text-2xs font-semibold tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          </li>
        ))}
      </ul>

      <div className="p-4">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            logout();
          }}
          className={cn(
            "flex h-12 w-full items-center justify-center gap-2 rounded-sm border text-base font-medium transition-colors outline-none focus-visible:ring-2",
            /* Signing out was reachable by keyboard but showed nothing at
               all when focused. The ring is tinted to the rail it sits on. */
            isDarkRail
              ? "border-white/25 hover:bg-white/10 focus-visible:ring-white"
              : "border-primary/40 text-primary hover:bg-primary/10 focus-visible:ring-ring",
          )}
        >
          <Icon name="logout" size={20} />
          تسجيل الخروج
        </button>
      </div>
    </nav>
  );
}
