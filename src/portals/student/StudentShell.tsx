import {
  StudentTabBar,
  StudentTopBar,
} from "@/portals/student/components/StudentChrome";
import { StudentStage } from "@/portals/student/components/StudentStage";

/**
 * The student shell, which deliberately does not reuse AppShell.
 *
 * Every student frame is one 1440-wide artboard: a 100px blue bar, the page,
 * and a 140px tab bar that sits at the **end of the page** rather than pinned
 * to the viewport - `1913:649` is 2464 tall with the bar at 2324, `1913:937` is
 * 2008 with the bar at 1868, both exactly `height - 140`. So the shell is a
 * plain column, not a fixed chrome.
 *
 * Width, centring and the artboard unit all come from `StudentStage`; nothing
 * about the container is decided here, so it cannot drift between pages.
 */
export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <StudentStage stageClassName="flex min-h-svh flex-col">
      <StudentTopBar />
      <main className="relative flex-1">{children}</main>
      <StudentTabBar />
    </StudentStage>
  );
}
