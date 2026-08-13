import { Link } from "react-router-dom";
import { StudentStage } from "@/portals/student/components/StudentStage";
import { Icon } from "@/components/icons";

export interface GateConfig {
  title: string;
  subtitle: string;
  /** Cautionary line under the subtitle, rendered in the alert colour. */
  note?: string;
  ctaLabel: string;
  ctaTo: string;
  closeTo: string;
}

/**
 * Full-bleed gate before a lesson, quiz or review
 * (frames 1913:1276, 2054:870, 2054:743).
 *
 * All three frames are the same screen with different copy and destination, so
 * this takes a config rather than existing three times.
 *
 * The photographic mountain backdrop is not exported yet; a dark gradient
 * stands in. The scrim over it is kept regardless, because the copy has to stay
 * legible once a real photo lands behind it.
 */
export function GateScreen({ config }: { config: GateConfig }) {
  return (
    <StudentStage stageClassName="bg-player relative flex min-h-svh flex-col overflow-hidden">
      {/* Backdrop placeholder + legibility scrim */}
      <div
        className="from-brand-blue-800/40 via-player to-player absolute inset-0 bg-gradient-to-b"
        aria-hidden
      />
      <div className="absolute inset-0 bg-black/45" aria-hidden />

      <div className="relative flex flex-1 flex-col p-5">
        <div className="flex justify-end">
          <Link
            to={config.closeTo}
            className="rounded-xs p-1 text-white/70 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white outline-none"
          >
            <Icon name="close" size={26} label="إغلاق" />
          </Link>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <h1 className="text-xl font-bold text-white">{config.title}</h1>
          <p className="text-lg text-white/90">{config.subtitle}</p>
          {config.note ? (
            <p className="text-destructive mt-6 text-base font-medium">
              {config.note}
            </p>
          ) : null}
        </div>

        <Link
          to={config.ctaTo}
          className="bg-primary hover:bg-primary/90 focus-visible:ring-ring se-page rounded-lg !py-0 py-4 text-center text-lg font-bold text-white transition-colors outline-none focus-visible:ring-2"
        >
          {config.ctaLabel}
        </Link>
      </div>
    </StudentStage>
  );
}
