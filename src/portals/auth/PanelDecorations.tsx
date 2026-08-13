/**
 * The scattered marks on the role-picker panel (`2412:1187`): a dotted grid, a
 * star, two open rings and a cloud. Drawn rather than exported, so they stay
 * crisp at any size and add no payload.
 *
 * **Role picker only.** The four sign-in frames have no decoration nodes, and
 * drawing these there put marks on top of the artwork.
 *
 * Purely decorative and behind the panel content, so these stay absolutely
 * positioned - unlike the illustration and the copy, which are in flow so they
 * can never collide. Each mark is placed clear of the artwork's own ink, not
 * merely clear of its bounding box, which is mostly transparent margin.
 */
export function PanelDecorations() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <svg
        className="absolute"
        style={{ left: "78.61%", top: "6.35%", width: "10.69%" }}
        viewBox="0 0 84 72"
        fill="none"
      >
        {Array.from({ length: 6 }).map((_, row) =>
          Array.from({ length: 7 }).map((__, col) => (
            <circle
              key={`${row}-${col}`}
              cx={4 + col * 13}
              cy={4 + row * 13}
              r="3"
              fill="#ffffff"
              fillOpacity="0.5"
            />
          )),
        )}
      </svg>

      <svg
        className="absolute"
        style={{ left: "35.14%", top: "14.36%", width: "4.58%" }}
        viewBox="0 0 42 42"
        fill="none"
      >
        <path
          d="M21 0l5.6 14.4L42 16.05l-11.55 9.9L34.65 42 21 33.6 7.35 42l4.2-16.05L0 16.05l15.4-1.65z"
          fill="#ffffff"
          fillOpacity="0.42"
        />
      </svg>

      <svg
        className="absolute"
        style={{ left: "56.53%", top: "9.08%", width: "2.5%" }}
        viewBox="0 0 20 20"
        fill="none"
      >
        <circle cx="10" cy="10" r="8.5" stroke="#ffffff" strokeWidth="2" />
      </svg>

      <svg
        className="absolute"
        style={{ left: "16.11%", top: "60.45%", width: "2.5%" }}
        viewBox="0 0 20 20"
        fill="none"
      >
        <circle cx="10" cy="10" r="8.5" stroke="#ffffff" strokeWidth="2" />
      </svg>

      {/* Cloud. Lifted from 15.82% to 12.7%: at the old top its lower right
          corner sat on the illustration's artwork - measured at 13.2% of the
          cloud's area over opaque pixels - and a decoration may not cover the
          main illustration. Moving the decoration is the fix; the artwork keeps
          its size. It now clears the artwork's ink by 10px and the dotted grid
          above it by the same, at 1440. */}
      <svg
        className="absolute"
        style={{ left: "65.97%", top: "12.7%", width: "16.67%" }}
        viewBox="0 0 119 60"
        fill="none"
      >
        <path
          d="M25 60c-13.8 0-25-8.9-25-19.9C0 29.1 11.2 20.2 25 20.2c2.2 0 4.4.2 6.4.7C35.6 8.7 47.6 0 61.8 0c17.2 0 31.2 12.7 31.2 28.4 0 1.1-.1 2.2-.2 3.3 1.7-.5 3.4-.7 5.2-.7 11.7 0 21 7.5 21 16.7 0 6.9-5.2 12.3-12.6 12.3z"
          fill="#ffffff"
          fillOpacity="0.82"
        />
      </svg>
    </div>
  );
}
