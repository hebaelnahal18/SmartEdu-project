import { useEffect, useState } from "react";

/**
 * `false` on the first render, `true` immediately after mount.
 *
 * The alternative - an entrance whose **resting** state is produced by the
 * animation itself - fails in a backgrounded or throttled tab. `animate-in`
 * compiles to `animation-fill-mode: both` and holds frame zero (`opacity: 0`)
 * whenever the animation does not run, and `@starting-style` has the same
 * shape: a transition that never advances leaves the element pinned to its
 * starting style. Either can mount a whole route invisible.
 *
 * A React state flip cannot fail that way. Effects always run, so the element
 * always ends up carrying the final class; the transition only makes the change
 * gradual, and if it never composites the content is simply there. The worst
 * case is no animation, never invisible content.
 *
 * No `requestAnimationFrame`: rAF is throttled in background tabs, which is
 * the very case being defended against.
 *
 * There is no reset: the hook has no key, so a caller that needs the entrance
 * to play again remounts the element (`PageTransition` keys on the pathname).
 * That keeps the "play again" decision where the caller can see it.
 */
export function useEntered(): boolean {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    /* A macrotask, so the browser has a chance to paint the start state and
       the change is a transition rather than a jump. If it does not paint in
       time the element still arrives at the final state - just instantly.
       The flip happens in the timer, not in the effect body: resetting state
       synchronously there is both a lint error and an extra render. */
    const id = setTimeout(() => setEntered(true), 0);
    return () => clearTimeout(id);
  }, []);

  return entered;
}
