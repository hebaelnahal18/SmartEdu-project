import { useLocation, useNavigationType } from "react-router-dom";
import { useEntered } from "@/components/motion/useEntered";

/**
 * The entrance every route plays.
 *
 * **Keyed on the pathname, and only the pathname.** The inner boundary remounts
 * when the route changes, which is what gives `useEntered` a fresh start, and
 * it does not remount for anything else: a React Query refetch, a filter change
 * or a re-render from state all leave it alone, so a page never replays its
 * entrance because data arrived.
 *
 * The key sits on `RouteEnter` rather than on the element, because the state
 * that has to reset lives in the hook, and a `key` on the returned `<div>`
 * would remount the node while leaving that state where it was.
 *
 * The start state is applied by React, never by `@starting-style` or
 * `animate-in`: the resting state must not be something an animation has to
 * produce, or a frame that never paints leaves the page invisible. `useEntered`
 * carries the detail.
 *
 * `data-nav` reports which way the user went. `POP` is the browser's own back
 * and forward, so those reverse the direction; everything else is a step
 * forward. The offset is resolved in CSS against the effective `dir`, so
 * nothing here assumes left-to-right.
 *
 * There is no exit animation, deliberately. React Router swaps the tree
 * synchronously, and holding the old route on screen to play it out needs a
 * presence layer that can strand a route if the animation never ends. An
 * entrance alone reads as continuous and cannot get stuck.
 *
 * The outer element is the entrance's containment boundary, which is what keeps
 * the movement out of the document's scrollable area - see `.se-route-clip` in
 * motion.css. It has to be a separate element: a box cannot clip its own
 * displacement, only an ancestor can.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  return (
    <RouteEnter
      key={pathname}
      direction={navigationType === "POP" ? "back" : "forward"}
    >
      {children}
    </RouteEnter>
  );
}

function RouteEnter({
  direction,
  children,
}: {
  direction: "forward" | "back";
  children: React.ReactNode;
}) {
  const entered = useEntered();

  return (
    <div className="se-route-clip">
      <div
        className="se-route"
        data-nav={direction}
        data-entered={entered ? "true" : "false"}
      >
        {children}
      </div>
    </div>
  );
}
