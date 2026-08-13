import { Link } from "react-router-dom";
import { useEntered } from "@/components/motion/useEntered";
import { Icon, type IconName } from "@/components/icons";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface TopbarUser {
  name: string;
  role: string;
  avatarUrl?: string;
}

/** One row of the messages panel, mapped from `/api/Messages` by the portal. */
export interface TopbarMessage {
  id: number;
  name: string;
  role: string;
  preview: string;
  time: string;
  unread: number;
}

/** One row of the notifications panel, mapped from the portal's own feed. */
export interface TopbarNotification {
  id: number;
  message: string;
  meta: string;
  time: string;
  isRead: boolean;
}

/**
 * Page header: title on the inline-start side, account controls on the far end.
 *
 * The mail, bell and account controls are buttons that open a panel each. The
 * panels are portalled by Radix rather than rendered inside the header, because
 * the header is a flex row inside `AppShell`'s `overflow-hidden` column - a
 * panel positioned as a normal child would be clipped by that ancestor long
 * before z-index came into it.
 */
export function Topbar({
  title,
  titleIcon,
  user,
  unreadMessages = 0,
  unreadNotifications = 0,
  messages = [],
  notifications = [],
  messagesTo,
  settingsTo,
  onSignOut,
  onOpenNav,
  className,
}: {
  title: string;
  titleIcon?: IconName;
  user: TopbarUser;
  unreadMessages?: number;
  unreadNotifications?: number;
  messages?: TopbarMessage[];
  notifications?: TopbarNotification[];
  /** Where "view all" in the messages panel goes. */
  messagesTo?: string;
  settingsTo?: string;
  onSignOut?: () => void;
  /** Shown only below the sidebar breakpoint. */
  onOpenNav?: () => void;
  className?: string;
}) {

  return (
    /* The bar has a fixed set of controls and one elastic title, so at narrow
       widths its own chrome is what has to give: the row is shorter, the gaps
       and the inline padding tighten, and only then does the title truncate.
       At 320 the full-size chrome consumed more than the bar had - the title
       was squeezed to *zero* width and vanished entirely, which reads as a bar
       that forgot to render its heading rather than as a truncated one. */
    <header
      className={cn(
        "border-border flex h-16 items-center gap-2 border-b px-4 sm:h-20 sm:gap-4 sm:px-6",
        className,
      )}
    >
      {onOpenNav ? (
        /* The name sits on the button, not only on the icon inside it. An
           `aria-label` on a child `<svg role="img">` is spec-valid but does not
           surface reliably. */
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenNav}
          className="lg:hidden"
          aria-label="فتح القائمة"
        >
          <Icon name="menu" label="فتح القائمة" />
        </Button>
      ) : null}

      {/* `flex-1`, not content width: the title claims what the controls leave
          instead of being the only thing competing for the remainder, so it
          truncates against a real box rather than collapsing to nothing. */}
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        {/* Hidden below `sm`. It is decoration - it repeats the glyph already
            marking the active item in the nav - and it costs 44px of a 256px
            bar, which is the difference between a readable heading and a bare
            ellipsis. The heading is the page's identity; the icon is not. */}
        {titleIcon ? (
          <span className="bg-primary text-primary-foreground hidden size-9 shrink-0 items-center justify-center rounded-sm sm:flex sm:size-11">
            <Icon name={titleIcon} size={20} className="sm:size-[22px]" />
          </span>
        ) : null}
        <h1 className="truncate text-base font-semibold sm:text-xl">{title}</h1>
      </div>

      {/* `shrink-0`: these are icon buttons with nothing to give up, and left
          shrinkable they squeezed each other into overlapping targets. */}
      <div className="flex shrink-0 items-center gap-1">
        <CounterPopover
          icon="mail"
          count={unreadMessages}
          label="الرسائل"
          title="الرسائل"
          emptyMessage="لا توجد رسائل"
          footer={
            messagesTo ? { to: messagesTo, label: "عرض كل الرسائل" } : undefined
          }
        >
          {messages.map((message) => (
            <li key={message.id}>
              <Link
                to={messagesTo ?? "#"}
                className="hover:bg-muted focus-visible:ring-ring flex w-full items-start gap-3 rounded-sm p-2 text-start outline-none focus-visible:ring-2"
              >
                <Avatar className="size-9 shrink-0">
                  <AvatarFallback>{message.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {message.name}
                    </span>
                    <span className="text-muted-foreground shrink-0 text-xs">
                      {message.time}
                    </span>
                  </span>
                  <span className="text-muted-foreground block truncate text-xs">
                    {message.preview}
                  </span>
                </span>
                {message.unread > 0 ? (
                  <span className="bg-primary text-primary-foreground mt-1 flex size-5 shrink-0 items-center justify-center rounded-full text-2xs font-semibold tabular-nums">
                    {message.unread}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </CounterPopover>

        <CounterPopover
          icon="notification"
          count={unreadNotifications}
          label="الإشعارات"
          title="الإشعارات"
          emptyMessage="لا توجد إشعارات"
        >
          {notifications.map((item) => (
            <li
              key={item.id}
              className={cn(
                "flex items-start gap-3 rounded-sm p-2",
                !item.isRead && "bg-muted/60",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "mt-1.5 size-2 shrink-0 rounded-full",
                  item.isRead ? "bg-border" : "bg-primary",
                )}
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm">{item.message}</span>
                <span className="text-muted-foreground block text-xs">
                  {item.meta}
                  {item.meta && item.time ? " · " : ""}
                  {item.time}
                </span>
              </span>
              {!item.isRead ? (
                <span className="sr-only">غير مقروء</span>
              ) : null}
            </li>
          ))}
        </CounterPopover>

        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`حساب ${user.name}`}
              className="hover:bg-muted focus-visible:ring-ring flex items-center gap-3 rounded-sm p-1 se-press outline-none focus-visible:ring-2 sm:ms-2 sm:p-1.5"
            >
              <Avatar className="size-9 sm:size-11">
                <AvatarImage src={user.avatarUrl} alt="" />
                <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <span className="hidden text-start sm:block">
                <span className="block text-base font-semibold">
                  {user.name}
                </span>
                <span className="text-muted-foreground block text-xs">
                  {user.role}
                </span>
              </span>
            </button>
          </PopoverTrigger>

          <PopoverContent className="w-64 p-2">
            <div className="border-border flex items-center gap-3 border-b p-2 pb-3">
              <Avatar className="size-10 shrink-0">
                <AvatarImage src={user.avatarUrl} alt="" />
                <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="text-muted-foreground truncate text-xs">
                  {user.role}
                </p>
              </div>
            </div>

            <div className="flex flex-col pt-2">
              {settingsTo ? (
                <Link
                  to={settingsTo}
                  className="hover:bg-muted focus-visible:ring-ring flex items-center gap-2 rounded-sm p-2 text-sm outline-none focus-visible:ring-2"
                >
                  <Icon name="settings" size={18} />
                  الاعدادات
                </Link>
              ) : null}

              {onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-destructive hover:bg-muted focus-visible:ring-ring flex items-center gap-2 rounded-sm p-2 text-start text-sm outline-none focus-visible:ring-2"
                >
                  <Icon name="logout" size={18} />
                  تسجيل الخروج
                </button>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}

/**
 * An icon button carrying an unread badge, opening a panel of its own rows.
 *
 * The badge count and the list are supplied separately: the count is the
 * server's own unread total, while the list is the most recent rows, so a
 * panel showing five items can still report twelve unread.
 */
function CounterPopover({
  icon,
  count,
  label,
  title,
  emptyMessage,
  footer,
  children,
}: {
  icon: IconName;
  count: number;
  label: string;
  title: string;
  emptyMessage: string;
  footer?: { to: string; label: string };
  children: React.ReactNode;
}) {
  const rows = Array.isArray(children) ? children : [children];
  const isEmpty = rows.flat().filter(Boolean).length === 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            count > 0
              ? `${label}: ${count} غير مقروء`
              : label
          }
          /* 40px below `sm`, 44 above. Still a comfortable touch target - the
             40px floor is the smaller of the two common guidelines - and the
             two of them together hand 8px back to the heading. */
          className="hover:bg-muted focus-visible:ring-ring relative flex size-10 items-center justify-center rounded-sm transition-colors outline-none focus-visible:ring-2 sm:size-11"
        >
          <Icon name={icon} size={22} />
          {count > 0 ? <UnreadBadge count={count} /> : null}
        </button>
      </PopoverTrigger>

      <PopoverContent className="p-2">
        <p className="border-border border-b px-2 pb-2 text-sm font-semibold">
          {title}
        </p>

        {isEmpty ? (
          <p className="text-muted-foreground px-2 py-6 text-center text-sm">
            {emptyMessage}
          </p>
        ) : (
          <ul className="max-h-80 overflow-y-auto py-1">{children}</ul>
        )}

        {footer && !isEmpty ? (
          <Link
            to={footer.to}
            className="text-primary hover:bg-muted focus-visible:ring-ring border-border block rounded-sm border-t p-2 text-center text-sm font-medium outline-none focus-visible:ring-2"
          >
            {footer.label}
          </Link>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}

/**
 * The unread count on a topbar control.
 *
 * Keyed on the number, so it scales in when the count first appears *and*
 * when it changes - a new message arriving is worth a glance. It does not
 * animate on every render, and it never repeats: no pulsing.
 */
function UnreadBadge({ count }: { count: number }) {
  return <UnreadBadgeInner key={count} count={count} />;
}

function UnreadBadgeInner({ count }: { count: number }) {
  const entered = useEntered();

  return (
    <span
      data-entered={entered ? "true" : "false"}
      className="se-pop bg-destructive text-destructive-foreground absolute top-1 end-1 min-w-4 rounded-full px-1 text-center text-2xs font-semibold tabular-nums"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
