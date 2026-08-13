import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
// `.js` extension, not `.ts`: tsconfig.node.json typechecks this file under
// node16 module resolution, which requires the emitted specifier. TypeScript
// maps it back to route-meta.ts, and esbuild inlines it when Vite loads the
// config, so the route table has exactly one definition.
import { resolveRouteMeta } from "./src/lib/seo/route-meta.js";

/**
 * The only publicly crawlable routes. Everything else in the app sits behind
 * sign-in and is excluded in `public/robots.txt` and by the runtime `noindex`
 * directive in `src/lib/seo/DocumentMeta.tsx`.
 */
const PUBLIC_ROUTES = [
  "/",
  "/sign-in",
  "/sign-in/student",
  "/sign-in/teacher",
  "/sign-in/parent",
  "/sign-in/admin",
];

/** Rewrites the `content` of a meta tag already present in the document. */
function setMeta(html: string, attr: string, key: string, value: string) {
  const re = new RegExp(
    `(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`,
    "i",
  );
  if (re.test(html)) return html.replace(re, `$1${escapeAttr(value)}$2`);
  // The multi-line form Prettier produces for long content values.
  const multi = new RegExp(
    `(<meta\\s*\\n\\s*${attr}="${key}"\\s*\\n\\s*content=")[^"]*(")`,
    "i",
  );
  return html.replace(multi, `$1${escapeAttr(value)}$2`);
}

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

/**
 * Emits the SEO files that need to be generated rather than served statically.
 *
 * Three jobs, all of them build-time because they need either the route table
 * or the deployment origin:
 *
 * 1. **Prerendered shells.** SmartEdu is a client-rendered SPA, so a crawler
 *    that runs no JavaScript would otherwise see one generic `index.html` for
 *    every URL. Each public route gets its own HTML file with its own title,
 *    description and canonical baked in. Only the public routes: everything
 *    behind sign-in is `noindex` by design and there is nothing to prerender.
 * 2. **sitemap.xml** and the absolute `Sitemap:` line in robots.txt.
 * 3. Absolute `og:url` / canonical / `og:image`, which share-card scrapers do
 *    not resolve from relative paths.
 *
 * (2) and (3) need an origin. `site` is resolved by the caller via Vite's own
 * `loadEnv` (below) - **not** read from `process.env` here, which Vite never
 * populates from `.env` files for the config/plugin context, only for client
 * code via `import.meta.env`. Reading `process.env.VITE_SITE_URL` directly
 * silently saw nothing and skipped this whole step even with `.env.production`
 * committed, which is the bug this signature exists to prevent. When no origin
 * resolves at all - no `.env` file and no shell override - rather than ship a
 * guessed domain (a wrong canonical is worse than a missing one) the build
 * skips the origin-dependent parts and logs why. The prerendered titles and
 * descriptions are emitted either way.
 */
function seoFiles(site: string): Plugin {
  let outDir = "dist";

  return {
    name: "smartedu-seo-files",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    // `writeBundle`, not `generateBundle`: robots.txt and index.html land in the
    // output directory by way of the public-dir copy and the HTML plugin, so
    // they can only be amended once they are on disk.
    writeBundle() {
      if (!site) {
        this.warn(
          "VITE_SITE_URL is not set - prerendering titles only; skipping sitemap.xml and absolute canonicals. Set it to the production origin for the full set.",
        );
      }

      const indexPath = path.join(outDir, "index.html");
      const template = fs.readFileSync(indexPath, "utf8");

      for (const route of PUBLIC_ROUTES) {
        const meta = resolveRouteMeta(route);
        let html = template;

        html = html.replace(
          /<title>[^<]*<\/title>/i,
          `<title>${meta.title}</title>`,
        );
        html = setMeta(html, "name", "description", meta.description);
        html = setMeta(html, "property", "og:title", meta.title);
        html = setMeta(html, "property", "og:description", meta.description);
        html = setMeta(html, "name", "twitter:title", meta.title);
        html = setMeta(html, "name", "twitter:description", meta.description);
        html = setMeta(
          html,
          "name",
          "robots",
          meta.index
            ? "index, follow, max-image-preview:large"
            : "noindex, nofollow",
        );

        if (site) {
          const url = `${site}${route}`;
          html = setMeta(html, "property", "og:image", `${site}/og-image.png`);
          html = setMeta(html, "name", "twitter:image", `${site}/og-image.png`);
          // `og:url` and the canonical have no tag in the template to rewrite -
          // both are absolute-only, so they exist only where an origin is known.
          html = html.replace(
            /<link rel="manifest"/,
            `<meta property="og:url" content="${url}" />\n` +
              `    <link rel="canonical" href="${url}" />\n` +
              `    <link rel="manifest"`,
          );
        }

        // `/` is the template itself; the rest become directory index files so
        // a static host serves them at their own path.
        const dest =
          route === "/"
            ? indexPath
            : path.join(outDir, route.slice(1), "index.html");
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, html);
      }

      if (!site) return;

      const today = new Date().toISOString().slice(0, 10);
      const urls = PUBLIC_ROUTES.map(
        (route) =>
          `  <url>\n` +
          `    <loc>${site}${route}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>monthly</changefreq>\n` +
          `    <priority>${route === "/" || route === "/sign-in" ? "1.0" : "0.8"}</priority>\n` +
          `  </url>`,
      ).join("\n");

      fs.writeFileSync(
        path.join(outDir, "sitemap.xml"),
        `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          `${urls}\n` +
          `</urlset>\n`,
      );

      const robotsPath = path.join(outDir, "robots.txt");
      if (fs.existsSync(robotsPath)) {
        const robots = fs.readFileSync(robotsPath, "utf8").trimEnd();
        fs.writeFileSync(
          robotsPath,
          `${robots}\n\nSitemap: ${site}/sitemap.xml\n`,
        );
      }
    },
  };
}

export default defineConfig(({ mode }) => {
  // Third argument "" (not the default "VITE_") so this also picks up a bare
  // `VITE_SITE_URL` set directly in the shell, matching how every other
  // `VITE_*` var in this file already behaves for client code. Vite merges in
  // this order: `.env`, `.env.[mode]`, then an actual shell/CI env var of the
  // same name wins over both - so `VITE_SITE_URL=... pnpm build` still
  // overrides `.env.production` without editing it.
  const env = loadEnv(mode, process.cwd(), "");
  const site = (env.VITE_SITE_URL ?? "").replace(/\/+$/, "");

  return {
    plugins: [
      /**
       * React Compiler.
       *
       * The repo already lints with the compiler's rules (`eslint-plugin-
       * react-hooks` v7 runs them by default) and reports no violations - but
       * the *build* was not running it, so nothing was actually being
       * memoized. Turning it on is what makes memoization automatic and
       * correct, rather than hand-placed `useMemo`/`useCallback` that drift
       * out of date with the code around them.
       *
       * Components the compiler cannot safely handle bail out individually and
       * behave exactly as they did before; the lint rule names them.
       */
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      seoFiles(site),
    ],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    /**
     * Both dev and preview are pinned to 5173.
     *
     * The API allows a fixed list of origins, and of the local ones only
     * `http://localhost:5173` is on it - `vite preview` defaulting to 4173 is
     * why the production build could not sign in locally while `pnpm dev`
     * could. `strictPort` matters as much as the number: without it Vite
     * silently moves to 5174 when 5173 is taken, and every request then fails
     * CORS with a browser-level error that says nothing about the port. Better
     * to refuse to start and say the port is in use.
     *
     * Consequence: dev and preview cannot run at the same time. That is the
     * intended trade - the alternative is a preview that cannot talk to the
     * API. The real fix is on the API: add the other local origins (and any
     * Vercel preview deployment domains) to its CORS allowlist.
     */
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
  };
});
