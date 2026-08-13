import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";

/**
 * Classroom card from the Classes screen (frame 2906:4486).
 *
 * The artwork panel is a chalkboard-toned placeholder until the illustrations
 * are exported from Figma; its aspect ratio and the text overlay position are
 * final, so dropping a real image behind the overlay changes nothing else.
 *
 * Props are flat rather than a `classroom` object so the card is not tied to
 * one endpoint's row shape - it is fed from `/api/TeacherDashboard/classes`.
 */
export function ClassCard({
  to,
  grade,
  subject,
  teacher,
  caption,
}: {
  to: string;
  /** Grade title overlaid on the artwork, e.g. "الصف الأول". */
  grade: string;
  subject: string;
  teacher: string;
  /** Short line under the card, e.g. the student count. */
  caption: string;
}) {
  return (
    <Link
      to={to}
      className="border-border bg-card hover:border-primary focus-visible:ring-ring group flex flex-col overflow-hidden rounded-md border transition-colors outline-none focus-visible:ring-2"
    >
      <div className="bg-chalkboard relative aspect-[16/9]">
        {/* Grade + subject sit over the artwork, as in the frame. */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-bold text-white drop-shadow">
            {grade}
          </span>
          <span className="text-sm text-white/85 drop-shadow">{subject}</span>
        </div>
      </div>

      {/* The label leads and the go affordance closes the row, aiming the way
          the card travels. Written the other way round the disc sat at the
          reading edge pointing back at nothing. */}
      <div className="flex items-center justify-between gap-3 p-3">
        <span className="min-w-0 text-start">
          <span className="block truncate text-sm font-medium">
            {subject} - {teacher}
          </span>
          <span className="text-success block text-xs">{caption}</span>
        </span>

        <span className="bg-success flex size-8 shrink-0 items-center justify-center rounded-full text-white">
          <Icon name="chevronEnd" size={16} />
        </span>
      </div>
    </Link>
  );
}
