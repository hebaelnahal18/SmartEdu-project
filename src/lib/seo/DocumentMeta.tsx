import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";
import { absoluteUrl } from "@/lib/seo/site";
import { resolveRouteMeta } from "@/lib/seo/route-meta";

/**
 * Keeps the document head in step with the router.
 *
 * Mounted once, inside the router and outside every portal, so no page has to
 * know it exists and none of them can disagree about the format of a title.
 * It rewrites the tags that `index.html` already ships rather than appending
 * duplicates, which is what a crawler and a share-card scraper both need.
 *
 * `useLayoutEffect` rather than `useEffect`: the title should be correct in the
 * same frame the route renders, so a screenshot or a back/forward navigation
 * never catches the previous page's title in the tab.
 */
export function DocumentMeta() {
  // `key` in the deps, not just pathname: a navigation to the SAME pathname
  // (e.g. leaving an error page for the route it crashed on) must still
  // re-stamp the head, because the error page overwrote it.
  const { pathname, key } = useLocation();

  useLayoutEffect(() => {
    const meta = resolveRouteMeta(pathname);
    const url = absoluteUrl(pathname);

    document.title = meta.title;

    setMeta("name", "description", meta.description);
    setMeta("property", "og:title", meta.title);
    setMeta("property", "og:description", meta.description);
    setMeta("property", "og:url", url);
    setMeta("name", "twitter:title", meta.title);
    setMeta("name", "twitter:description", meta.description);

    // Share-card scrapers do not resolve relative image paths, so the absolute
    // form has to be written in even though `index.html` ships a root-relative
    // one for anything that reads the raw document.
    const image = absoluteUrl("/og-image.png");
    setMeta("property", "og:image", image);
    setMeta("name", "twitter:image", image);

    // Signed-in portal views are one family's or one school's data. They are
    // excluded here as well as in robots.txt, because a link shared out of the
    // product can reach a crawler that never fetched robots.txt for that path.
    setMeta(
      "name",
      "robots",
      meta.index
        ? "index, follow, max-image-preview:large"
        : "noindex, nofollow",
    );

    // No `hreflang` alternates: the product ships in Arabic only, so every
    // route has exactly one address and one language. `og:locale` is stamped
    // once in `index.html` for the same reason.
    setLink("canonical", url);
  }, [pathname, key]);

  return null;
}

function setMeta(keyAttr: "name" | "property", key: string, content: string) {
  const selector = `meta[${keyAttr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(keyAttr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}
