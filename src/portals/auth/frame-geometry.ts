import type { AuthRole } from "@/portals/auth/config";

/**
 * Per-frame geometry for the sign-in screens, in artboard pixels.
 *
 * Transcribed per role and deliberately **not** shared: the frames disagree
 * about the mark's size and position, where the form column starts, and how big
 * the panel artwork is. Reusing one page's numbers on another would stop being a
 * reproduction.
 *
 * The artboard is 1440x1024 with the panel occupying the right half
 * (x 720..1440). Everything converts to percentages at render, so a frame pixel
 * here lands on the same relative spot at any width.
 */
export const PANEL = { x: 720, w: 720, h: 1024 };

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Figma's own crop transform for an image node.
 *
 * Every one of these nodes is a **window onto a larger scene**, not a fitted
 * picture: the teacher's mark, for instance, scales its source to 658.5% and
 * offsets it -284.75%/-100% so the 200x105 box shows only the graduation cap.
 * Fitting the whole export into the box renders a different image, so these are
 * copied verbatim from the design file and the crop is reproduced exactly.
 */
export interface Crop {
  w: string;
  h: string;
  left: string;
  top: string;
}

export interface FramedImage {
  rect: Rect;
  crop: Crop;
  /**
   * Whether the node is horizontally flipped relative to its export.
   *
   * Figma emits only the scale and offset for a mirrored image node, never the
   * mirror itself, so the flip is recorded here: the teacher, admin and parent
   * illustrations are mirrored, the student's is not, and no greeting or mark
   * is.
   */
  flipX?: boolean;
}

export interface SignInFrame {
  /** Form column: 508 wide in every frame, but the top differs. */
  column: { x: number; y: number; w: number };
  /** Mark above the heading, in artboard coordinates. */
  mark: FramedImage;
  /** Greeting artwork on the panel. */
  greeting: FramedImage;
  /** Panel illustration. */
  illustration: FramedImage;
  /** Caption origin and width. */
  caption: { x: number; y: number; w: number };
}

export const SIGN_IN_FRAMES: Partial<Record<AuthRole, SignInFrame>> = {
  // 2414:1083
  student: {
    column: { x: 100, y: 250, w: 508 },
    mark: {
      // 2414:1087 "image 58"
      rect: { x: 248, y: 138, w: 213, h: 112 },
      crop: {
        w: "123.87%",
        h: "156.95%",
        left: "-13.63%",
        top: "-28.81%",
      },
    },
    greeting: {
      // 2414:1307 "image 69"
      rect: { x: 952, y: 85, w: 388, h: 180 },
      crop: { w: "116.89%", h: "167.87%", left: "-8.83%", top: "-23.11%" },
    },
    illustration: {
      // 2414:1086 "image 44"
      rect: { x: 867, y: 277, w: 475, h: 366 },
      crop: { w: "121.31%", h: "104.92%", left: "-10.78%", top: "0%" },
    },
    caption: { x: 994, y: 728, w: 288 },
  },

  // 2414:1131
  teacher: {
    column: { x: 100, y: 238, w: 508 },
    mark: {
      // 2414:1136 "image 22" - the graduation cap, cropped hard out of a wide
      // scene rather than fitted.
      rect: { x: 270, y: 133, w: 200, h: 105 },
      crop: { w: "658.5%", h: "836.19%", left: "-284.75%", top: "-100%" },
    },
    greeting: {
      // 2414:1167 "image 68"
      rect: { x: 957, y: 114, w: 383, h: 187 },
      crop: { w: "130.72%", h: "178.4%", left: "-14.38%", top: "-32.06%" },
    },
    illustration: {
      // 2414:1135 "image 42". This frame reports the node at x=1331, past the
      // 1440 artboard and in a different space from every sibling, so its x is
      // taken from the render: the 513px box centres on the caption block's
      // centre, 1063.5.
      rect: { x: 807, y: 318, w: 513, h: 381 },
      crop: { w: "135.35%", h: "121.62%", left: "-19.86%", top: "-11.29%" },
      // Mirrored: the node renders the woman on the right and the monitor
      // centre-left, the export has them reversed.
      flipX: true,
    },
    caption: { x: 854, y: 755, w: 419 },
  },

  // 2414:1132
  admin: {
    column: { x: 100, y: 238, w: 508 },
    mark: {
      // 2414:1182 "image 30" - the shield, and the only portrait mark of the
      // four: 98 wide by 119 tall.
      rect: { x: 318, y: 119, w: 98, h: 119 },
      crop: { w: "416.26%", h: "228.57%", left: "-158.27%", top: "-56.92%" },
    },
    greeting: {
      // 2414:1213 "image 67"
      rect: { x: 960, y: 102, w: 383, h: 180 },
      crop: { w: "121.52%", h: "172.39%", left: "-8.39%", top: "-34.68%" },
    },
    illustration: {
      // 2414:1183 "image 41". Reported at x=1343, past the artboard and in the
      // same broken space as the teacher's, so its x comes from the render: the
      // 487px box spans 855..1342, where the desk scene sits.
      rect: { x: 855, y: 331, w: 487, h: 362 },
      crop: { w: "120%", h: "107.56%", left: "-5.7%", top: "-7.56%" },
      // Mirrored: the node puts the monitor on the left and the plant and books
      // behind it, the export puts them on the right.
      flipX: true,
    },
    caption: { x: 856, y: 755, w: 446 },
  },

  // 2414:1710
  parent: {
    column: { x: 100, y: 238, w: 508 },
    mark: {
      // 2414:1712 "image 32"
      rect: { x: 253, y: 139, w: 201.6, h: 99 },
      crop: { w: "177.95%", h: "241.82%", left: "-37.28%", top: "-64.24%" },
    },
    greeting: {
      // 2414:1743 "image 70".
      //
      // The frame's own crop here is `w-[111.06%] h-[150.37%]`, which on a
      // 383x180 box scales the source to 425x271 - an aspect of 1.572 against
      // the file's 1.5. That node is **non-uniformly scaled**: a ~5% vertical
      // squash, and the only one of the four greetings with the fault.
      //
      // Reproduced at a uniform scale instead, because an image may not be
      // distorted. The width is the frame's, so the horizontal crop is
      // untouched; the height is derived from the file's own ratio
      // (425.36 / 1.5 = 283.57, or 157.54% of 180) and `top` is shifted to hold
      // the same relative vertical centre (27.76/270.7 of the taller image).
      rect: { x: 957, y: 125, w: 383, h: 180 },
      crop: { w: "111.06%", h: "157.54%", left: "-5.93%", top: "-16.15%" },
    },
    illustration: {
      // 2414:1713 "image 40". Reported at x=1340, past the artboard and in the
      // same broken space as the teacher's and admin's, so its x comes from the
      // render: the 516px box spans 823..1339, where the family sits.
      rect: { x: 823, y: 319, w: 516, h: 411 },
      crop: { w: "147.17%", h: "123.04%", left: "-2.42%", top: "-13.11%" },
      // Mirrored: the node seats the father on the right with the phone held on
      // the left, the export reverses the family.
      flipX: true,
    },
    caption: { x: 886, y: 786, w: 414 },
  },
};

const pct = (v: number, total: number) => `${(v / total) * 100}%`;

/**
 * Panel-relative box for a node drawn on the illustration side.
 *
 * Sized by **width plus an aspect ratio**, never by two independent
 * percentages. The panel's width and height scale with different things - the
 * viewport's width and its height - so a `width: %` / `height: %` pair only
 * agrees at exactly 1440x1024 and skews the box everywhere else, which squashes
 * the cropped image inside it. Locking the ratio keeps every artwork
 * proportional at any viewport.
 */
export function panelBox(rect: Rect): React.CSSProperties {
  return {
    left: pct(rect.x - PANEL.x, PANEL.w),
    top: pct(rect.y, PANEL.h),
    width: pct(rect.w, PANEL.w),
    aspectRatio: `${rect.w} / ${rect.h}`,
  };
}

/** Panel-relative origin for a positioned run of text. */
export function panelRun(box: {
  x: number;
  y: number;
  w: number;
}): React.CSSProperties {
  return {
    left: pct(box.x - PANEL.x, PANEL.w),
    top: pct(box.y, PANEL.h),
    width: pct(box.w, PANEL.w),
  };
}

/**
 * Column-relative box for the mark, whose x is an artboard coordinate.
 *
 * Width and aspect ratio only, for the same reason as `panelBox`: this box used
 * a percentage width with a fixed pixel height, so below 1440 the width shrank
 * while the height did not and the cropped artwork inside was squashed by up to
 * 36%.
 */
export function columnBox(
  rect: Rect,
  column: { x: number; w: number },
): React.CSSProperties {
  return {
    left: pct(rect.x - column.x, column.w),
    width: pct(rect.w, column.w),
    aspectRatio: `${rect.w} / ${rect.h}`,
  };
}

/**
 * Row the mark sits in. Its height tracks the column's width so the mark scales
 * proportionally instead of keeping a fixed pixel height.
 */
export function markRow(
  rect: Rect,
  column: { w: number },
): React.CSSProperties {
  return { width: "100%", aspectRatio: `${column.w} / ${rect.h}` };
}

