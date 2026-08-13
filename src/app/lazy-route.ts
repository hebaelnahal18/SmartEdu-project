import { lazy } from "react";

/**
 * `React.lazy`, hardened against a chunk that is no longer on the server.
 *
 * Every route is code-split, so a navigation is an HTTP request for a hashed
 * chunk, and an open tab built against a previous deploy names chunks the
 * server has since replaced. Fetching the document again resolves it: a fresh
 * `index.html` names the chunks that exist. One reload, guarded by a session
 * flag so a genuinely broken build fails loudly instead of looping, and the
 * flag is cleared once any chunk loads so a later deploy can recover the same
 * way. If the retry also fails the original error is rethrown to the boundary.
 */
const RELOAD_FLAG = "smartedu.chunk-reload";

function clearFlag() {
  try {
    sessionStorage.removeItem(RELOAD_FLAG);
  } catch {
    /* private mode: the flag simply never persists, and the guard degrades to
       "reload every time", which is still better than a dead page. */
  }
}

function alreadyReloaded(): boolean {
  try {
    return sessionStorage.getItem(RELOAD_FLAG) === "1";
  } catch {
    return false;
  }
}

function markReloaded() {
  try {
    sessionStorage.setItem(RELOAD_FLAG, "1");
  } catch {
    /* see above */
  }
}

export function lazyRoute<
  // Mirrors React's own `lazy` signature. A narrower constraint cannot express
  // "a component with whatever props it happens to have" and breaks inference
  // for routes that take one, such as the per-role sign-in page.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends React.ComponentType<any>,
>(load: () => Promise<{ default: T }>) {
  return lazy<T>(async () => {
    try {
      const module = await load();
      clearFlag();
      return module;
    } catch (error) {
      if (alreadyReloaded()) throw error;
      markReloaded();
      window.location.reload();
      // The reload takes over; this never settles, which keeps Suspense on its
      // fallback rather than flashing the error page before the navigation.
      return await new Promise<never>(() => {});
    }
  });
}
