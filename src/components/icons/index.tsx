import {
  Activity,
  Add,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowLeft2,
  ArrowRight,
  ArrowRight2,
  ArrowUp,
  Award,
  Book1,
  Call,
  Calendar,
  CalendarTick,
  Camera,
  Chart,
  Chart2,
  ClipboardText,
  Clock,
  CloseCircle,
  Danger,
  DocumentText,
  DocumentText1,
  DocumentUpload,
  Edit2,
  Element3,
  Eye,
  Filter,
  Folder2,
  Gallery,
  HamburgerMenu,
  Heart,
  Home2,
  Import,
  InfoCircle,
  Location,
  Lock,
  Logout,
  MessageQuestion,
  MessageText,
  Microphone2,
  Monitor,
  MoreCircle,
  Notification,
  Paperclip,
  Play,
  Profile,
  Profile2User,
  SearchNormal1,
  Send2,
  Setting2,
  ShieldTick,
  Sms,
  Sort,
  StatusUp,
  Teacher,
  TickCircle,
  Timer,
  Trash,
  UserRemove,
  UserTick,
  VolumeHigh,
  VolumeLow,
} from "iconsax-reactjs";
import { cn } from "@/lib/utils";

/**
 * SmartEdu icon layer.
 *
 * The Figma file draws ~90% of its glyphs from Iconsax (`vuesax/linear/*`),
 * with a handful of Solar and stray Lucide/Tabler icons. We standardise on
 * Iconsax so the set reads as one hand, and map the strays onto it here rather
 * than shipping three icon languages.
 *
 * Components should reference the semantic name (`icon="students"`), never the
 * vendor name, so the underlying set can be swapped without touching screens.
 */

const registry = {
  // Navigation
  dashboard: Element3,
  home: Home2,
  teachers: Teacher,
  students: Profile,
  parents: Profile2User,
  lessons: DocumentText,
  assignments: ClipboardText,
  quizzes: MessageQuestion,
  messages: MessageText,
  announcements: Send2,
  reports: Chart,
  schedule: Calendar,
  attendance: UserTick,
  grades: Chart2,
  settings: Setting2,
  classes: Book1,
  resources: Folder2,
  leaderboard: Award,

  // Actions
  menu: HamburgerMenu,
  add: Add,
  edit: Edit2,
  delete: Trash,
  view: Eye,
  search: SearchNormal1,
  filter: Filter,
  more: MoreCircle,
  upload: DocumentUpload,
  download: Import,
  attach: Paperclip,
  microphone: Microphone2,
  logout: Logout,
  sort: Sort,
  play: Play,
  bookmark: Archive,
  gallery: Gallery,
  file: DocumentText1,

  // Audio playback.
  //
  // The review frames draw a speaker for "play" and a *snail* for "play
  // slowly". Iconsax has no snail, and inventing one would break the single-set
  // rule above, so the pair is carried by two speaker weights that are clearly
  // distinguishable at 26px. The meaning itself rides on each button's label,
  // never on the glyph alone.
  audio: VolumeHigh,
  audioSlow: VolumeLow,

  // Status & feedback
  success: TickCircle,
  danger: Danger,
  heart: Heart,
  info: InfoCircle,
  close: CloseCircle,
  lock: Lock,
  shield: ShieldTick,
  notification: Notification,
  mail: Sms,
  clock: Clock,
  timer: Timer,
  userRemove: UserRemove,

  /* Contact details. The parent settings frame draws these three from other
     sets - `mdi:email-outline`, `line-md:phone`, `humbleicons:location` - and
     they are mapped onto Iconsax here for the reason at the top of this file:
     one hand across the app, and screens never name a vendor. `mail` above
     already covers the envelope. */
  phone: Call,
  location: Location,
  camera: Camera,

  /* Performance read-outs on the linked-student rows. `trendUp` is the rising
     jagged line the frame draws beside a stable child; `activity` is the flat
     pulse, for a child whose status is anything else - a rising arrow next to
     "الأداء ضعيف" would contradict its own caption. */
  trendUp: StatusUp,
  activity: Activity,

  /* The attendance summary row. `schedule` is the plain calendar the nav uses;
     these two are the frames' own glyphs for "days attended" and for a remote
     SmartEdu session, and neither had an entry. */
  calendarTick: CalendarTick,
  monitor: Monitor,

  // Directional - see DIRECTIONAL below.
  // Base glyphs are the LTR rendering: `*Start` points left, `*End` points
  // right. The rtl: mirror then swaps them, so `arrowStart` points at the
  // inline-start edge in both directions.
  arrowUp: ArrowUp,
  arrowDown: ArrowDown,
  arrowStart: ArrowLeft,
  arrowEnd: ArrowRight,
  chevronStart: ArrowLeft2,
  chevronEnd: ArrowRight2,
} as const;

export type IconName = keyof typeof registry;

/**
 * Icons that point somewhere and must mirror when direction flips.
 *
 * Note the naming: `arrowStart`/`arrowEnd` are *logical*, matching CSS
 * inline-start/inline-end. In RTL `arrowStart` visually points right, in LTR it
 * points left. Screens say "go to the next item" and get the correct arrow in
 * both directions - nobody hand-picks `ArrowLeft` per locale, which is how
 * mirrored layouts usually end up with backwards chevrons.
 */
const DIRECTIONAL = new Set<IconName>([
  "arrowStart",
  "arrowEnd",
  "chevronStart",
  "chevronEnd",
  // Horizontal motion: the door-and-arrow and the megaphone both point along
  // the reading axis, so both turn with it.
  "logout",
  "announcements",
  // `download` and `upload` are deliberately **not** here. Their arrows move on
  // the vertical axis, which direction does not flip, so mirroring them only
  // reverses the asymmetric tray behind the arrow - a visible change that buys
  // nothing. Vertical-motion icons stay put in RTL.
]);

export type IconVariant =
  | "Linear"
  | "Outline"
  | "Bold"
  | "Bulk"
  | "Broken"
  | "TwoTone";

export interface IconProps {
  name: IconName;
  /** Pixel size. The file uses 20 / 24 / 30 / 33; 24 is the common case. */
  size?: number;
  /** Iconsax weight. The design is drawn almost entirely in Linear. */
  variant?: IconVariant;
  /** Defaults to `currentColor` so icons inherit text colour. */
  color?: string;
  className?: string;
  /**
   * Icons are decorative by default and hidden from assistive tech. Pass a
   * label when the icon is the only content of a control (an icon-only button).
   */
  label?: string;
}

export function Icon({
  name,
  size = 24,
  variant = "Linear",
  color = "currentColor",
  className,
  label,
}: IconProps) {
  const Glyph = registry[name];

  return (
    <Glyph
      size={size}
      variant={variant}
      color={color}
      className={cn(
        "shrink-0",
        DIRECTIONAL.has(name) && "rtl:-scale-x-100",
        className,
      )}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}
