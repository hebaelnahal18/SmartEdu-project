import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@/components/icons";
import { resolveRouteLabel } from "@/lib/seo/route-meta";
import { formatNumber } from "@/lib/format";
import { useLogout } from "@/hooks/api/useAuth";
import { useStudentDashboard } from "@/hooks/api/useStudent";
import { cn } from "@/lib/utils";
import brandLogoSrc from "@/assets/brand/logo.webp";
import coinSrc from "@/assets/student/coin.webp";
import diamondSrc from "@/assets/student/diamond.webp";
import settingsGearSrc from "@/assets/student/settings-gear.webp";


/**
 * The portal mark (`2429:2495`): a `#8eb6ff` disc, a white disc inside it, and
 * the SmartEdu glyph cropped out of a much larger render.
 *
 * Sized entirely in percentages of its own box, so one component serves the
 * 53px instance in the top bar and the 85px one on the lesson screens.
 */
export function StudentLogo({
  className,
  style,
  label,
}: {
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}) {
  return (
    <span
      className={cn("relative block shrink-0", className)}
      style={style}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span className="absolute inset-0 rounded-full bg-[#8eb6ff]" />
      <span className="absolute inset-[9.38%] rounded-full bg-white" />
      {/* The official mark, in the same window the frame's crop occupied
          (20.31% inset, 415:452 box). The frame cropped this mark out of a
          soft glow render; the brand master is the same art on transparency,
          so the crop machinery went with the glow. */}
      <img
        src={brandLogoSrc}
        alt=""
        className="pointer-events-none absolute object-contain select-none"
        style={{
          left: "20.31%",
          width: "58.58%",
          top: "18.755%",
          aspectRatio: "415 / 452",
        }}
      />
    </span>
  );
}

/**
 * Titles the bar carries instead of the score row.
 *
 * The same 100px `#1684ff` bar appears in two forms across the file: the score
 * bar of `2429:2527`, and a plain bar holding one 32px title - `2123:784` names
 * it "nav" and centres "مراجعة" in it. The bar itself is shared; only what sits
 * inside it changes, so this is a variant rather than a second header.
 */
const NAV_TITLES: Record<string, string> = {
  "/student/review": "مراجعة",
};

/**
 * Routes whose frame draws no bar at all.
 *
 * `2387:1321` runs its content from y 0 and puts a bare back chevron at 1339/40
 * where the bar would be. Suppressing the bar here keeps the decision with the
 * shared header rather than letting a page opt out on its own.
 *
 * A prefix rather than a set of exact paths: the course screens are
 * `/student/review/courses` and `/student/review/courses/{subjectId}`, and one
 * of those carries an id, so there is no fixed string to match.
 */
function isHeaderless(pathname: string): boolean {
  return (
    pathname === "/student/review/courses" ||
    pathname.startsWith("/student/review/courses/")
  );
}

/**
 * The third form of the bar - `2221:963`, the `nav` on `2215:936`.
 *
 * A 24px title held against the bar's inline-start edge with a back chevron
 * beside it, and a settings disc at the far end. Its own record rather than an
 * entry in `NAV_TITLES` because the two variants place their titles
 * differently: that one centres a 32px title on the artboard, this one runs a
 * 24px one off the edge next to a control.
 */
const PAGE_BARS: Record<string, { title: string; settingsTo: string }> = {
  "/student/profile": { title: "صفحة الطالب", settingsTo: "/student/settings" },
};

/**
 * The top bar (`2429:2527`, and the titled `nav` variants of `2123:784` and
 * `2221:963`).
 *
 * `dir="ltr"` on the row: the frame puts the coin pill at the **left** and the
 * three controls at the right, which is the one place in this portal that does
 * not mirror. Left to the page's own direction the row would swap sides.
 */
export function StudentTopBar() {
  const { pathname } = useLocation();
  const title = NAV_TITLES[pathname];
  const pageBar = PAGE_BARS[pathname];

  if (isHeaderless(pathname)) return <RouteHeading pathname={pathname} />;

  if (pageBar) return <StudentPageBar {...pageBar} />;

  if (title) {
    return (
      <div className="se-topbar">
        {/* Centred on the artboard: the frame's 94-wide title box starts at 673
            of 1440, and its 21px line sits at 40 in the 100px bar. Sized in
            CSS, not here, so it reflows with the bar on a phone. */}
        <h1 className="se-topbar-title">{title}</h1>
      </div>
    );
  }

  return (
    <>
      <RouteHeading pathname={pathname} />
      <StudentScoreBar />
    </>
  );
}

/**
 * The `2221:963` bar: a settings disc at one end, and the title with its back
 * chevron at the other.
 *
 * Laid out as a centred flex row rather than by the frame's four coordinates,
 * because the row reproduces all of them - the disc's centre lands on 49.5
 * against the frame's 50, the chevron and the title share the bar's own
 * centre line - and it is what lets the whole bar reflow into the 64px phone
 * variant without restating a single position.
 */
function StudentPageBar({
  title,
  settingsTo,
}: {
  title: string;
  settingsTo: string;
}) {
  const navigate = useNavigate();

  return (
    <div className="se-topbar">
      <div className="se-pagebar-row">
        <div className="se-pagebar-lead">
          {/* `-1` in history rather than a fixed parent: this page is reached
              from the chrome of any tab, so there is no one route to go back
              to. With no entry to return to - a cold load on this URL - the
              student's own tab stands in. */}
          <button
            type="button"
            onClick={() =>
              window.history.length > 1 ? navigate(-1) : navigate("/student")
            }
            aria-label="رجوع"
            className="se-pagebar-back focus-visible:ring-ring rounded-xs outline-none focus-visible:ring-2"
          >
            <span aria-hidden className="se-pagebar-back-glyph" />
          </button>
          <h1 className="se-pagebar-title">{title}</h1>
        </div>

        <Link
          to={settingsTo}
          aria-label="الإعدادات"
          className="se-pagebar-settings focus-visible:ring-ring outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          <img src={settingsGearSrc} alt="" className="select-none" />
        </Link>
      </div>
    </div>
  );
}

/**
 * The page's `h1` for the screens whose frame draws no title.
 *
 * Most student frames put a score bar where a heading would go, which leaves
 * those pages starting at `h2` with no document heading at all. This supplies
 * one for assistive tech and for the heading outline a crawler reads, without
 * painting anything: `sr-only` keeps the artboard pixel-identical.
 */
function RouteHeading({ pathname }: { pathname: string }) {
  const label = resolveRouteLabel(pathname);
  return label ? <h1 className="sr-only">{label}</h1> : null;
}

function StudentScoreBar() {
  /* The two figures in the pill were the literals 105 and 95%. Both are real:
     `/api/StudentDashboard/my-dashboard` reports `totalExperiencePoints` and
     `completionRate`. They read as 0 until the query lands rather than showing
     a number the account has not earned. */
  const dashboard = useStudentDashboard();
  const points = dashboard.data?.progressive?.totalExperiencePoints ?? 0;
  const progress = Math.round(dashboard.data?.progressive?.completionRate ?? 0);

  const logout = useLogout();

  /* The portrait opens the student's own page (`2215:936`), which is the only
     way into it: the frame gives it no tab, and its own bar carries a back
     chevron and a settings disc, so it is reached from the chrome and left
     again the same way. Editing still lives one step further in, off the
     settings list that disc opens. */
  const controls = [
    {
      key: "logo",
      to: "/student/profile",
      label: "صفحة الطالب",
      node: <StudentLogo className="size-full" />,
    },
  ];

  return (
    <div className="se-topbar">
      <div dir="ltr" className="se-topbar-row">
        <div className="se-coin-pill">
          <img src={coinSrc} alt="" className="se-coin-icon select-none" />
          <p className="se-coin-value">{formatNumber(points)}</p>
          {/* A 1px rule turned upright, rounded caps, as the frame draws it. */}
          <span aria-hidden className="se-coin-divider" />
          <img
            src={diamondSrc}
            alt=""
            className="se-coin-icon se-coin-icon--sm select-none"
          />
          <p className="se-coin-value">{formatNumber(progress)}%</p>
          <span className="sr-only">
            {`${formatNumber(points)} نقطة، ${formatNumber(progress)}% تقدم`}
          </span>
        </div>

        <div className="se-topbar-controls">
          {controls.map((control) => (
            <Link
              key={control.key}
              to={control.to}
              aria-label={control.label}
              className="se-topbar-control focus-visible:ring-ring outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            >
              {control.node}
            </Link>
          ))}

          {/* The frame drew a third control in this slot - a moon "theme"
              toggle the product has no themes for. Signing out is the action
              the portal actually needs and had none of: every other portal
              offers it from its chrome, and without it a student on a shared
              device could not end their session at all. It takes the omitted
              slot so the row keeps the frame's geometry. */}
          <button
            type="button"
            onClick={logout}
            aria-label="تسجيل الخروج"
            className="se-topbar-control focus-visible:ring-ring relative outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
          >
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[#8eb6ff] text-white">
              <Icon name="logout" className="size-[55%]" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The tab bar (`2429:1831`).
 *
 * Text only, no icons, and the four labels are placed at the frame's own
 * x-percentages rather than distributed evenly - they are not on a grid, and
 * spacing them equally would move every one of them.
 */
const TABS = [
  { to: "/student", label: "تعلم", left: "12.08%", end: true, badge: false },
  { to: "/student/review", label: "مراجعة", left: "31.11%", end: false, badge: false },
  /* `badge: true` marks the one tab that carries a count; the figure itself
     comes from the dashboard rather than the frame's literal 3. */
  { to: "/student/assignments", label: "واجبات", left: "52.57%", end: false, badge: true },
  { to: "/student/leaderboard", label: "لوحة الصدارة", left: "74.31%", end: false, badge: false },
] as const;

export function StudentTabBar() {
  const location = useLocation();
  const dashboard = useStudentDashboard();
  const pending = dashboard.data?.progressive?.pendingAssignments ?? 0;

  const isActive = (to: string, end?: boolean) =>
    end
      ? location.pathname === to
      : location.pathname === to || location.pathname.startsWith(`${to}/`);

  return (
    <nav aria-label="التنقل الرئيسي" className="se-tabbar">
      <div className="se-tabbar-row">
        {TABS.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={isActive(tab.to, tab.end) ? "page" : undefined}
            className={cn(
              "se-tabbar-item focus-visible:ring-ring rounded-sm outline-none focus-visible:ring-2",
              isActive(tab.to, tab.end) ? "text-[#1684ff]" : "text-black",
            )}
            style={{ left: tab.left }}
          >
            {tab.label}
            {tab.badge && pending > 0 ? (
              <>
                <span aria-hidden className="se-tabbar-badge">
                  {formatNumber(pending)}
                </span>
                <span className="sr-only">
                  {" "}
                  {`- ${formatNumber(pending)} غير مسلَّمة`}
                </span>
              </>
            ) : null}
          </Link>
        ))}
      </div>
    </nav>
  );
}
