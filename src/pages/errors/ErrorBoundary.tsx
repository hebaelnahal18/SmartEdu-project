import { Component } from "react";
import { useLocation } from "react-router-dom";
import ServerErrorPage from "@/pages/errors/ServerErrorPage";

/**
 * The application's last line: a render crash anywhere below shows the 500
 * page instead of a white screen.
 *
 * Keyed by `location.key` - unique per history entry - so any navigation,
 * including the error page's own "go back" and "home" actions and even one to
 * the same pathname, remounts the boundary and gives the app a clean attempt.
 * The error itself still reaches the console (and whatever error reporting is
 * added later) via `componentDidCatch`.
 */
class Boundary extends Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    console.error("Unhandled render error:", error, info.componentStack);
  }

  render() {
    return this.state.failed ? <ServerErrorPage /> : this.props.children;
  }
}

export function AppErrorBoundary({ children }: { children: React.ReactNode }) {
  const { key } = useLocation();
  return <Boundary key={key}>{children}</Boundary>;
}
