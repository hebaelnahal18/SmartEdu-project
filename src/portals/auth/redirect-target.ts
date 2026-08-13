/**
 * The path a guard turned someone away from, if it is safe to return them to.
 *
 * `RequireRole` puts the refused location in the navigation state, and the
 * role picker forwards it to the sign-in form. Navigation state is not a
 * trusted input - it survives history entries and can be set by anything that
 * links into the app - so only a plain in-app path is accepted:
 *
 * - it must start with a single `/`, which rules out `https://evil.test` and
 *   the protocol-relative `//evil.test` that a bare `startsWith("/")` check
 *   would happily pass through to `navigate()`;
 * - it must not carry a scheme or a backslash, which some parsers fold into a
 *   forward slash.
 *
 * Anything else is dropped and the caller falls back to the role's own home.
 */
export function redirectTarget(state: unknown): string | undefined {
  if (typeof state !== "object" || state === null) return undefined;

  const from = (state as { from?: unknown }).from;
  const path =
    typeof from === "string"
      ? from
      : typeof from === "object" && from !== null
        ? buildPath(from as Record<string, unknown>)
        : undefined;

  if (!path) return undefined;
  if (!path.startsWith("/")) return undefined;
  if (path.startsWith("//") || path.startsWith("/\\")) return undefined;
  if (path.includes("\\")) return undefined;
  if (/^\/+\w+:/.test(path)) return undefined;

  return path;
}

/** React Router hands back a `Location`, not a string. */
function buildPath(from: Record<string, unknown>): string | undefined {
  const { pathname, search, hash } = from;
  if (typeof pathname !== "string") return undefined;
  return (
    pathname +
    (typeof search === "string" ? search : "") +
    (typeof hash === "string" ? hash : "")
  );
}
