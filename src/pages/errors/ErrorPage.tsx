import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useEntered } from "@/components/motion/useEntered";
import {
  PORTAL_CONFIG,
  type Portal,
} from "@/components/layout/nav-config";
import brandLogoSrc from "@/assets/brand/logo.webp";

/**
 * The one error surface, parameterised by status.
 *
 * Rendered full-screen on the portal surround (`--muted`) rather than inside
 * any shell: an unknown URL has no portal context to draw chrome from, and the
 * page has to stand on its own at `/xyz` just as well as at `/student/xyz`.
 *
 * What it borrows from the system, deliberately: the surround colour, the
 * white card with the soft 5%-black drop shadow every metric card uses, the
 * shared `Button` (44px primary / outline pair), and the brand mark in the
 * student top bar's disc motif. Nothing here is new visual language.
 *
 * When the URL starts with a portal prefix the primary action returns to that
 * portal's dashboard and the quick links are that portal's own nav, read from
 * `PORTAL_CONFIG` so a renamed section cannot drift. Anywhere else the only
 * honest destination is the portal picker.
 */
export function ErrorPage({
  code,
  title,
  description,
  hint,
  primaryTo,
  primaryLabel,
  showQuickLinks = true,
}: {
  code: string;
  title: string;
  description: string;
  /** Second, softer line under the description. */
  hint: string;
  /**
   * Overrides for the primary action. The default is derived from the URL's
   * portal prefix, which is right for a 404 but exactly wrong for a 403 -
   * there the URL names the portal the user may NOT enter, and the caller
   * knows the one they may.
   */
  primaryTo?: string;
  primaryLabel?: string;
  showQuickLinks?: boolean;
}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const portal = pathname.split("/")[1] as Portal;
  const config = (PORTAL_CONFIG as Partial<Record<string, (typeof PORTAL_CONFIG)[Portal]>>)[
    portal
  ];

  // DocumentMeta has already stamped this pathname's route metadata (it runs
  // earlier in tree order); this corrects it to what is actually on screen.
  // Keyed to the pathname so moving between two unknown URLs re-applies it.
  useEffect(() => {
    document.title = `${title} | منصة التعليم SmartEdu`;
    document.head
      .querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex, nofollow");
  }, [pathname, title]);

  /* Guard-rendered pages never reach `PageTransition` - they replace the
     portal instead of rendering inside it - so the entrance lives here, on
     the one component 403, 404 and 500 all share. */
  const entered = useEntered();

  return (
    <main className="bg-muted flex min-h-svh items-center justify-center p-4 sm:p-6">
      <div
        data-entered={entered ? "true" : "false"}
        className="se-rise bg-card w-full max-w-md rounded-[12px] px-6 py-10 text-center sm:px-10"
        style={{ filter: "drop-shadow(0 4px 5px rgba(0,0,0,0.05))" }}
      >
        {/* The brand mark in the disc the student top bar draws it in. */}
        <span
          aria-hidden
          className="relative mx-auto block size-24 rounded-full bg-[#8eb6ff]"
        >
          <span className="absolute inset-[9.4%] rounded-full bg-white" />
          <img
            src={brandLogoSrc}
            alt=""
            className="absolute inset-[20%] size-[60%] object-contain select-none"
          />
        </span>

        <h1 className="mt-6">
          <span className="text-primary block text-6xl leading-none font-bold tabular-nums">
            {code}
          </span>
          <span className="text-foreground mt-3 block text-xl font-bold">
            {title}
          </span>
        </h1>

        <p className="text-foreground mt-3 text-base">{description}</p>
        <p className="text-muted-foreground mt-1 text-sm">{hint}</p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild>
            <Link to={primaryTo ?? (config ? `/${config.id}` : "/sign-in")}>
              {primaryLabel ??
                (config
                  ? `العودة إلى ${config.subtitle}`
                  : "الذهاب إلى تسجيل الدخول")}
            </Link>
          </Button>
          <Button variant="outline" onClick={() => navigate(-1)}>
            الرجوع للصفحة السابقة
          </Button>
        </div>

        {config && showQuickLinks ? (
          <nav aria-label="روابط سريعة" className="mt-8">
            <p className="text-muted-foreground text-sm">أو انتقل مباشرة إلى:</p>
            <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1">
              {config.nav.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-primary focus-visible:ring-ring rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </main>
  );
}
