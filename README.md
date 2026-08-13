# SmartEdu — منصة التعليم

An Arabic-first (RTL) education platform with four portals — student, teacher,
parent and system administrator — implemented pixel-faithfully from the Figma
design file.

**Stack:** React 19 · Vite · TypeScript · Tailwind CSS v4 · shadcn/ui ·
React Router · Recharts. Fonts (Poppins + Noto Sans Arabic) are self-hosted;
the app makes no external requests.

## Development

```bash
pnpm install
pnpm dev
```

The API origin is read from `VITE_API_URL` (`.env`); there is no local backend,
so development points at the deployed API. The dev server is pinned to
`http://localhost:5173`, which is the local origin on the API's CORS allowlist.

Routes: `/sign-in` (portal picker) → `/student`, `/teacher`, `/parent`,
`/admin`. Every portal is behind a session: without one the guard redirects to
`/sign-in`, and a signed-in role that requests another portal gets the 403 page.
Signing in stores the session token and role; "تذكرني" decides whether it
outlives the browser session. Logout clears it along with every cached
response.

## Production build

```bash
pnpm build
```

The deployed origin lives in **`.env.production`** (`VITE_SITE_URL`), currently
`https://smartedu-project.vercel.app`. With it resolved, the build emits
`sitemap.xml`, appends the `Sitemap:` line to `robots.txt`, and writes absolute
canonical / `og:url` / `og:image` tags into the prerendered pages. To build for
a different origin without editing that file, pass it on the shell — it wins
over `.env.production`:

```bash
VITE_SITE_URL=https://your-domain pnpm build
```

With no origin resolved at all, the build still succeeds (and warns): titles
and descriptions are prerendered, but anything requiring an absolute URL is
skipped rather than guessed.

The output in `dist/` is fully static. **The host must rewrite unknown paths to
the app shell** (SPA fallback) — the public routes are prerendered as real
files, but everything behind sign-in is client-routed. Without the rewrite,
deep links into the portals return the server's 404 instead of the app.
`vercel.json` already carries this rewrite for Vercel; other static hosts
(Netlify, Cloudflare Pages, S3+CloudFront, nginx) need the equivalent.

**On Vercel the fallback must target `/`, not `/index.html`.** `cleanUrls` is
on, which takes `.html` off every served path — so `/index.html` stops being a
servable path and becomes a 308 to `/`. A rewrite pointing at it therefore
resolves to nothing and the request ends as Vercel's own `NOT_FOUND`. That is
not a visible failure everywhere: `/`, `/sign-in` and the four `/sign-in/:role`
paths are prerendered as real files and are matched by the filesystem before
rewrites are consulted, so they keep working while every deep link 404s. If
`cleanUrls` is ever turned off, `/index.html` becomes servable again and either
destination works.

Rewrites run *after* the filesystem, so `/assets/*` is served as itself and
never reaches the fallback. The `(?!api/)` in the source is defensive only:
every API call goes to the absolute origin in `VITE_API_URL`, so nothing
same-origin under `/api` exists today, and this keeps it that way if a Vercel
function is ever added.

Checks: `pnpm lint`, `pnpm test`, `pnpm build` (which typechecks first).

## API types

`swagger.json` at the repository root is the API contract. The request/response
models in `src/api/types/models.ts` are generated from it and must not be edited
by hand — re-run the generator when the spec changes:

```bash
pnpm api:types
```

## Branding assets

`brand/logo.png` is the official logo master. Everything branded is generated
from it — never edit the derived files by hand:

```bash
pnpm brand:icons    # favicon.ico, PNG icons, apple-touch, maskable, og-image
pnpm brand:images   # re-encode any new PNG/JPG under src/assets to WebP
```

`brand:icons` verifies centring and the maskable safe zone by measuring the
rendered pixels; its output is committed in `public/`.

## Structure

```
src/
  App.tsx                 root router, role guards, error boundary
  portals/{student,teacher,parent,admin}/   one route group + pages per portal
  portals/auth/           portal picker + sign-in screens
  pages/errors/           404 / 403 / 500 + RequireRole + ErrorBoundary
  components/             shared UI (shadcn/ui base, layout, data, icons)
  api/                    axios client, auth/error interceptors, response types
  services/               one module per API area; owns URLs and payloads
  hooks/api/              React Query hooks + the single query-key table
  stores/auth.ts          session store (token, user, role)
  lib/seo/                route → title/description table, runtime head manager
  styles/                 portal theme tokens + student artboard geometry
scripts/                  brand asset + image pipeline (sharp)
```

Two conventions worth knowing before editing:

- **The student portal is a scaled artboard.** Every student frame is drawn on
  a 1440-wide artboard; `--u` (one artboard pixel) drives all geometry. See
  `src/styles/student-frames.css` for the system and its phone behaviour.
- **SEO metadata lives in one table** (`src/lib/seo/route-meta.ts`), consumed
  at runtime by `DocumentMeta` and at build time by the prerender step in
  `vite.config.ts`. Add new routes there.
