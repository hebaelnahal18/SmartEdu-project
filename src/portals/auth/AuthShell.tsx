import { cn } from "@/lib/utils";

/**
 * The canonical authentication layout. **Every** auth page renders through this
 * - role picker, sign in, and the reset/OTP screens - so the illustration side,
 * the spacing and the responsive behaviour cannot drift between them.
 *
 * Structure, and why:
 *
 * - The default panel is a **vertical flow**, not absolutely positioned
 *   children: the illustration is width-driven and the text height-driven, so
 *   placing both at independent percentages lets them collide on a wide
 *   viewport. A flex column cannot overlap at any aspect ratio.
 * - A page that supplies `panelContent` places its own artwork at frame
 *   coordinates, and gets a **stage** locked to the artboard's panel ratio to do
 *   it in. One scale factor drives every offset and size inside it, which is what
 *   keeps a coordinate composition from shearing into itself off-ratio.
 * - The illustration is always **above** the text and centred in the panel.
 * - The content column is **top-aligned**, never vertically centred.
 * - Below `md` the whole panel is removed from the layout, so the form gets the
 *   full width with no empty band.
 *
 * RTL: the panel is the first child, so it renders at the inline-start edge -
 * the right, in Arabic - which is the side every auth frame puts it on.
 */
export function AuthShell({
  portal,
  circleClass,
  panelTextClass = "text-white",
  panelContent,
  illustration,
  headingArt,
  heading,
  caption,
  captionClass,
  decorations,
  children,
}: {
  /** Portal whose tokens theme this screen. */
  portal: string;
  /** Fill for the bleeding circle behind the panel. */
  circleClass: string;
  /**
   * Colour for the panel copy.
   *
   * The frames tint each circle differently - `#7CB8FF`, `#F1E3FF`,
   * `#1B2F7A`, `#FDEFF6`, `#1DBF90` - so the copy over it cannot be one
   * colour. White on the two pale ones would be unreadable, and the frames use
   * dark ink there.
   */
  panelTextClass?: string;
  /** Artwork. Sized by the caller; centred and kept above the text here. */
  /**
   * Panel composition, supplied whole. The sign-in frames place the
   * greeting, the artwork and the caption at fixed coordinates
   * rather than stacking them, so those pages pass their own composition
   * and it is reproduced as drawn. When omitted the default flow stack
   * below is used, which is what the role-picker frame draws.
   */
  panelContent?: React.ReactNode;
  illustration?: React.ReactNode;
  /**
   * Greeting rendered as artwork above the illustration, which is how the
   * sign-in frames draw it. When supplied, the text heading is not rendered.
   */
  headingArt?: React.ReactNode;
  heading: string;
  caption: string;
  /** Caption type and colour, where the frame differs from the heading. */
  captionClass?: string;
  /** Optional scattered marks, drawn behind the panel content. */
  decorations?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      data-portal={portal}
      className="bg-background text-body relative min-h-svh"
    >
      {/* The clip lives on this layer, not on the page root: `overflow-hidden`
          on the root also clips the content, and on a short viewport the last
          card was cut off with no way to scroll to it. An `inset-0` layer takes
          the root's full grown height and contains only the circle's bleed. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className={cn(
            "absolute hidden rounded-[50%] md:block",
            circleClass,
          )}
          style={{
            /* `inset-inline-end`, not `left`: the circle is the panel's
               backdrop, so it has to travel with the panel when the document
               flips. The frame measures it 49.31% in from the panel's outer
               edge, which is the right in Arabic and the left in English - a
               physical `left` pinned it to the right half in both, leaving the
               English page with its artwork on one side and the colour behind
               the form on the other. */
            insetInlineEnd: "49.31%",
            top: "-4.79%",
            width: "72.08%",
            height: "114.45%",
          }}
        />
      </div>

      <div className="relative flex min-h-svh flex-col md:flex-row">
        <section className="relative hidden min-h-svh w-1/2 shrink-0 flex-col items-center justify-center md:flex">
          {/* A composition supplied whole gets its own **stage**: a box locked to
              the artboard's 720x1024 panel ratio, centred in the panel.

              Without it the absolute coordinates resolved against the panel's
              padding box, whose width and height scale with different things, so
              the composition sheared - the artwork drifting one way, the caption
              another, and at some ratios into each other. Sizing the stage by
              `min(panel width, panel height x 720/1024)` makes every offset,
              width and gap scale by one factor, so the frame's separation between
              greeting, illustration and caption is preserved exactly at
              every viewport. */}
          {panelContent ? (
            <div
              className="relative"
              style={{
                width: "min(100%, 70.3125svh)",
                aspectRatio: "720 / 1024",
                // A container, so the composition's *type* can scale with the
                // stage in `cqw` alongside its boxes. Fixed pixel type in a
                // proportional layout does not hold: at 768 the caption ran
                // 138px past its own box and 66px outside the panel, into the
                // form.
                containerType: "inline-size",
              }}
            >
              {panelContent}
            </div>
          ) : null}

          {/* The default flow panel, which is what the role-picker frame draws:
              artwork above the copy, in flow, so the two cannot overlap at any
              aspect ratio. The padding lives here rather than on the section, so
              it cannot narrow the stage above. */}
          {panelContent ? null : (
            <div className="flex w-full flex-col items-center justify-center gap-8 px-6 py-10 lg:px-10">
              {decorations}

              {/* The sign-in frames set the greeting as artwork above the
                  illustration; the role picker sets it as text below. */}
              {headingArt ? (
                <div className="relative flex w-full max-w-[388px] shrink-0 justify-center">
                  {headingArt}
                </div>
              ) : null}

              {/* Illustration: above the text, centred, and in flow.

                  The frame puts 530px of artwork inside a 720px panel. This
                  percentage resolves against the panel's *content* box, which
                  the padding has already narrowed, so it is 82.8% rather than
                  73.6% - both land on 530 at 1440. It scales with the panel from
                  there; the cap keeps it sane on an ultra-wide screen. */}
              <div className="relative flex w-[82.8%] max-w-[620px] shrink-0 justify-center">
                {illustration}
              </div>

              {/* Panel copy sits below the artwork, right-aligned. */}
              <div
                className={cn(
                  "flex w-full max-w-[391px] shrink-0 flex-col gap-4",
                  panelTextClass,
                )}
              >
                <div className="flex flex-col text-start font-bold">
                  {headingArt ? null : (
                    <p className="text-[28px] leading-[44px] lg:text-[36px] lg:leading-[52px]">
                      {heading}
                    </p>
                  )}
                  <p
                    className={cn(
                      "text-[18px] leading-[34px] lg:text-[24px] lg:leading-[46px]",
                      captionClass,
                    )}
                  >
                    {caption}
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Top-aligned, never vertically centred. */}
        <main className="flex min-w-0 flex-1 items-start justify-center px-5 pt-6 pb-6 sm:px-6 tall:pt-12 tall:pb-12 lg:tall:pt-[88px]">
          {children}
        </main>
      </div>
    </div>
  );
}
