/**
 * Site-level constants shared by the runtime head manager, the manifest and the
 * structured data.
 *
 * The canonical origin is deliberately not hardcoded: it comes from
 * `VITE_SITE_URL` at build time (`.env.production`, or the shell), and every
 * canonical, `og:url` and sitemap entry follows it. With it unset the app falls
 * back to the origin it is served from, which is correct for a single-origin
 * deployment and harmless in development.
 */
export const SITE_URL: string = (
  (import.meta.env.VITE_SITE_URL as string | undefined) ??
  (typeof window !== "undefined" ? window.location.origin : "")
).replace(/\/+$/, "");

export function absoluteUrl(pathname: string): string {
  return SITE_URL ? `${SITE_URL}${pathname}` : pathname;
}
