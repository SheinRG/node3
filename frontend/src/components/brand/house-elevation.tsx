import { cn } from "@/lib/utils";

const BALUSTERS = Array.from({ length: 13 }, (_, i) => 254 + i * 10);
const HATCH = Array.from({ length: 28 }, (_, i) => 20 + i * 16);

/**
 * Line drawing of a two-storey front elevation with dimension lines, in the
 * style of an architect's drawing. Colour comes from `currentColor`.
 */
export function HouseElevation({
  className,
  caption = "Front elevation · 1:100",
}: {
  className?: string;
  caption?: string | null;
}) {
  return (
    <svg
      viewBox="0 0 480 340"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("h-auto w-full", className)}
    >
      {/* ground */}
      <path d="M16 300H464" strokeWidth="1.75" />
      <g strokeOpacity="0.35">
        {HATCH.map((x) => (
          <path key={x} d={`M${x} 308l8-8`} />
        ))}
      </g>

      {/* mass, parapet, floor slab, plinth */}
      <rect x="80" y="96" width="320" height="192" />
      <rect x="72" y="80" width="336" height="16" />
      <path d="M64 80H416" strokeOpacity="0.5" />
      <rect x="72" y="184" width="336" height="10" />
      <rect x="72" y="288" width="336" height="12" />

      {/* ground floor: windows and door */}
      <rect x="108" y="212" width="80" height="52" />
      <path d="M148 212v52M108 226h80" strokeOpacity="0.6" />
      <rect x="292" y="212" width="80" height="52" />
      <path d="M332 212v52M292 226h80" strokeOpacity="0.6" />
      <rect x="212" y="206" width="56" height="82" />
      <rect x="220" y="214" width="40" height="66" strokeOpacity="0.45" />
      <circle cx="256" cy="250" r="1.75" fill="currentColor" stroke="none" />

      {/* first floor: window, sliding door and balcony railing */}
      <rect x="108" y="118" width="80" height="50" />
      <path d="M148 118v50" strokeOpacity="0.6" />
      <rect x="256" y="112" width="112" height="72" />
      <path d="M312 112v38" strokeOpacity="0.6" />
      <path d="M244 150H388" strokeWidth="1.75" />
      <g strokeOpacity="0.55">
        {BALUSTERS.map((x) => (
          <path key={x} d={`M${x} 150v34`} />
        ))}
      </g>

      {/* dimension lines */}
      <g strokeOpacity="0.55" strokeWidth="1">
        <path d="M80 74V44M400 74V44M80 52H400M76 56l8-8M396 56l8-8" />
        <path d="M408 80H446M408 300H446M440 80V300M436 84l8-8M436 304l8-8" />
      </g>
      <g
        fill="currentColor"
        stroke="none"
        fontFamily="var(--font-geist-mono), ui-monospace, monospace"
        fontSize="11"
        letterSpacing="0.06em"
      >
        <text x="240" y="44" textAnchor="middle">
          32′-0″
        </text>
        <text x="458" y="190" textAnchor="middle" transform="rotate(-90 458 190)">
          22′-6″
        </text>
        {caption ? (
          <text x="16" y="332" fillOpacity="0.7">
            {caption.toUpperCase()}
          </text>
        ) : null}
      </g>
    </svg>
  );
}
