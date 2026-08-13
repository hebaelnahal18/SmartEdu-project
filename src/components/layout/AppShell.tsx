import { useCallback, useEffect, useRef, useState } from "react";
import { SidebarNav } from "@/components/layout/SidebarNav";
import {
  Topbar,
  type TopbarMessage,
  type TopbarNotification,
  type TopbarUser,
} from "@/components/layout/Topbar";
import { PORTAL_CONFIG, type Portal } from "@/components/layout/nav-config";
import type { IconName } from "@/components/icons";
import { cn } from "@/lib/utils";
import { useEntered } from "@/components/motion/useEntered";

/**
 * The shared shell for the admin, teacher and parent portals.
 *
 * `data-portal` is set here and nowhere else: it is the single switch that
 * repoints every accent token for the subtree (see styles/portals.css), which
 * is why no component below needs to know which portal it is rendering in.
 *
 * The student portal has its own shell - a top bar plus a bottom tab bar - and
 * deliberately does not reuse this one.
 */
export function AppShell({
  portal,
  title,
  titleIcon,
  user,
  unreadMessages,
  unreadNotifications,
  messages,
  notifications,
  messagesTo,
  settingsTo,
  onSignOut,
  children,
}: {
  portal: Exclude<Portal, "student">;
  title: string;
  titleIcon?: IconName;
  user: TopbarUser;
  unreadMessages?: number;
  unreadNotifications?: number;
  messages?: TopbarMessage[];
  notifications?: TopbarNotification[];
  messagesTo?: string;
  settingsTo?: string;
  onSignOut?: () => void;
  children: React.ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);
  const config = PORTAL_CONFIG[portal];

  /**
   * The navigation drawer, below the sidebar breakpoint.
   *
   * It was a plain `<div>`: no role, so assistive technology announced a stack
   * of links with nothing to say they belonged to a modal layer; Escape did
   * nothing; focus stayed behind on the page, so a keyboard user opened the
   * drawer and then tabbed through the content underneath it; and on close
   * focus was lost to the body rather than returned to the button that opened
   * it. Below `lg` this is the only route to navigation, so none of that was
   * recoverable without a mouse.
   *
   * Only behaviour and attributes are added here - the markup, classes and
   * layout are untouched, so nothing about how it looks changes.
   */
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const openNav = useCallback(() => {
    // Remember what to hand focus back to, whatever opened it.
    triggerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setNavOpen(true);
  }, []);

  const closeNav = useCallback(() => setNavOpen(false), []);

  useEffect(() => {
    if (!navOpen) return;
    const panel = panelRef.current;
    if (!panel) return;

    const opener = triggerRef.current;
    // Land on the panel itself rather than its first link, so the drawer is
    // announced before its contents are read out.
    panel.focus();

    const focusable = () =>
      [
        ...panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.offsetParent !== null || el === panel);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeNav();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;

      /* Wrap at both ends, and pull focus in when it is still on the panel
         itself, so Tab can never reach the page behind the drawer. */
      if (!event.shiftKey && (active === last || active === panel)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (!opener?.isConnected) return;

      /* By the time this runs React has already detached the panel, so the
         focus it held has fallen back to `<body>` - checking `panel.contains`
         alone would never match and focus would simply be lost. Restore
         whenever nothing meaningful holds it, and leave it alone when
         something else has deliberately taken it. */
      const active = document.activeElement;
      const focusWasLost =
        active === null || active === document.body || panel.contains(active);
      if (focusWasLost) opener.focus();
    };
  }, [navOpen, closeNav]);

  return (
    <div
      data-portal={portal}
      /* Fixed shell height, not min-height: the rail and topbar stay put while
         <main> scrolls internally. That is also what makes the table's sticky
         header work, since sticky needs a real scroll container above it. */
      className="bg-background text-body flex h-svh gap-4 p-4"
    >
      {/* Rail: always present from lg up, a drawer below that. */}
      <SidebarNav config={config} className="hidden lg:flex" />

      {navOpen ? (
        <NavDrawer
          panelRef={panelRef}
          config={config}
          onClose={closeNav}
        />
      ) : null}

      <div
        className={cn(
          "bg-card flex min-w-0 flex-1 flex-col overflow-hidden rounded-lg",
        )}
      >
        <Topbar
          title={title}
          titleIcon={titleIcon}
          user={user}
          unreadMessages={unreadMessages}
          unreadNotifications={unreadNotifications}
          messages={messages}
          notifications={notifications}
          messagesTo={messagesTo}
          settingsTo={settingsTo}
          onSignOut={onSignOut}
          onOpenNav={openNav}
        />
        <main className="min-h-0 flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}

/**
 * The mobile navigation drawer.
 *
 * Its own component so `useEntered` mounts *with* the panel - the hook cannot
 * live in `AppShell`, which stays mounted whether the drawer is open or not,
 * and a hook cannot be called conditionally.
 *
 * Enter only. The panel is `role="dialog"` with a focus trap, and an exit
 * animation means holding it mounted until something reports the animation
 * finished; if that never arrives the drawer stays open with focus trapped
 * inside it. Closing instantly is the safer failure.
 */
function NavDrawer({
  panelRef,
  config,
  onClose,
}: {
  panelRef: React.RefObject<HTMLDivElement | null>;
  config: React.ComponentProps<typeof SidebarNav>["config"];
  onClose: () => void;
}) {
  const entered = useEntered();

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-label={config.subtitle}
      tabIndex={-1}
      /* `overflow-hidden`: the panel starts translated a full width off the
         inline-start edge, and without clipping that off-screen box adds a
         horizontal scrollbar for the length of the entrance. */
      className="fixed inset-0 z-50 overflow-hidden outline-none lg:hidden"
    >
      <button
        type="button"
        aria-label="إغلاق القائمة"
        onClick={onClose}
        data-entered={entered ? "true" : "false"}
        className="se-scrim absolute inset-0 bg-black/40"
      />
      <div
        data-entered={entered ? "true" : "false"}
        className="se-drawer absolute inset-y-0 start-0 p-4"
      >
        <SidebarNav
          config={config}
          onNavigate={onClose}
          className="shadow-raised h-full"
        />
      </div>
    </div>
  );
}
