import { Link } from "react-router-dom";
import { Icon } from "@/components/icons";

/**
 * The header every student drill-down draws: a back control, then the title.
 *
 * Both sit at the inline-start edge - the right, in Arabic - which is where
 * `2265:1340`, `2265:7630` and `2123:789` all put them.
 *
 * The glyph is `chevronStart`, not `chevronEnd`. `chevronStart` points at the
 * inline-start edge in both directions, so in Arabic it points **right**, back
 * the way the reader came. `chevronEnd` points the other way and reads as
 * "forward", which is what several of these screens were shipping.
 */
export function StudentPageHeader({
  title,
  backTo,
  backLabel,
}: {
  /** Omitted where the screen titles itself further down, as `2123:805` does. */
  title?: string;
  backTo: string;
  backLabel: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Link
        to={backTo}
        className="text-muted-foreground hover:text-foreground rounded-xs p-1 transition-colors focus-visible:ring-2 focus-visible:ring-ring outline-none"
      >
        <Icon name="chevronStart" size={22} label={backLabel} />
      </Link>
      {title ? <h2 className="text-base font-bold">{title}</h2> : null}
    </div>
  );
}
