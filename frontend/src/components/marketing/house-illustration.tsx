import { cn } from "@/lib/utils";
import { BoundaryWalls, HouseBackground } from "./house/house-background";
import { HouseDefs } from "./house/house-defs";
import { MeterBox, Railing, RoofTank, WallLights, WallUnit } from "./house/house-fixtures";
import { BalconyDoor, EntranceDoor, Window } from "./house/house-openings";
import { paletteFor, type HouseVariant } from "./house/house-palette";
import { HouseWear, HouseWires } from "./house/house-wear";

const INK = "#1A1A17";

const LABELS: Record<HouseVariant, string> = {
  before:
    "Illustration of a two-storey house before renovation: stained off-white plaster, a weathered grey parapet, grilled windows and a rusty metal balcony railing.",
  after:
    "The same house after renovation: terracotta paint, slate stone cladding on the ground floor and pillars, a wood-look panel feature wall and a glass balcony railing.",
};

interface HouseIllustrationProps {
  variant: HouseVariant;
  className?: string;
  /** Prefix for internal SVG ids; change it if the same variant renders twice on one page. */
  idPrefix?: string;
}

/**
 * Hand-drawn elevation of a modern two-storey Indian house. Both variants share every
 * coordinate, so a before/after slider reads as a material swap, not a different picture.
 */
export function HouseIllustration({ variant, className, idPrefix = "facade-house" }: HouseIllustrationProps) {
  const prefix = `${idPrefix}-${variant}`;
  const url = (name: string) => `url(#${prefix}-${name})`;
  const p = paletteFor(variant, prefix);
  const before = variant === "before";
  const shared = { variant, palette: p, url };

  return (
    <svg
      viewBox="0 0 960 640"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={LABELS[variant]}
      className={cn("block size-full", className)}
    >
      <HouseDefs prefix={prefix} variant={variant} />
      <HouseBackground url={url} />
      <RoofTank variant={variant} palette={p} />

      {/* Volume A: left block */}
      <rect x="168" y="106" width="340" height="8" fill={p.coping} />
      <rect x="172" y="114" width="332" height="36" fill={p.parapet} />
      <rect x="176" y="150" width="324" height="180" fill={p.wallUpperLeft} />
      <rect x="176" y="346" width="324" height="202" fill={p.wallLowerLeft} />
      <rect x="170" y="330" width="336" height="16" fill={p.band} />
      <rect x="170" y="330" width="336" height="1.5" fill="#FFFFFF" opacity="0.4" />
      <rect x="170" y="548" width="336" height="14" fill={p.plinth} />

      {/* Volume B: taller right block with box frame, balcony and car porch */}
      <rect x="492" y="76" width="308" height="8" fill={p.coping} />
      <rect x="496" y="84" width="300" height="38" fill={p.parapet} />
      <rect x="500" y="122" width="292" height="208" fill={p.wallUpperRight} />
      <rect x="772" y="146" width="8" height="184" fill={INK} opacity="0.1" />
      <rect x="520" y="138" width="252" height="192" fill={p.frame} />
      <rect x="534" y="152" width="224" height="178" fill={p.recess} />
      <rect x="534" y="152" width="224" height="14" fill={url("ao")} />
      <rect x="534" y="152" width="10" height="178" fill={INK} opacity="0.12" />
      <rect x="500" y="350" width="292" height="198" fill={p.porchWall} />
      <rect x="500" y="350" width="292" height="198" fill={url("porch")} />
      <rect x="690" y="446" width="44" height="102" fill={p.utilityDoor} />
      <rect x="690" y="446" width="44" height="4" fill={INK} opacity="0.3" />
      {[508, 756].map((x) => (
        <g key={x}>
          <rect x={x} y="350" width="28" height="198" fill={p.pillar} />
          <rect x={x + 20} y="350" width="8" height="198" fill={INK} opacity="0.16" />
          <rect x={x} y="350" width="2" height="198" fill="#FFFFFF" opacity="0.18" />
        </g>
      ))}
      <rect x="492" y="330" width="308" height="20" fill={p.band} />
      <rect x="492" y="330" width="308" height="1.5" fill="#FFFFFF" opacity="0.4" />
      <rect x="492" y="548" width="308" height="14" fill={p.plinth} />
      <rect x="499" y="84" width="1.5" height="478" fill={INK} opacity="0.12" />

      {before ? <HouseWear url={url} /> : null}

      <Window x={216} y={186} w={120} h={100} panes={3} curtain {...shared} />
      <Window x={392} y={196} w={60} h={60} panes={1} {...shared} />
      <Window x={344} y={418} w={124} h={80} panes={3} {...shared} />
      <EntranceDoor {...shared} />
      <BalconyDoor {...shared} />
      <WallUnit {...shared} />
      <MeterBox variant={variant} />
      <Railing variant={variant} url={url} />
      {before ? null : <WallLights url={url} />}

      {/* Shared lighting: sun from the upper left, contact shadows under projections */}
      <rect x="168" y="106" width="340" height="456" fill={url("light")} />
      <rect x="492" y="76" width="308" height="486" fill={url("light")} />
      <rect x="172" y="114" width="332" height="10" fill={url("ao")} />
      <rect x="496" y="84" width="300" height="10" fill={url("ao")} />
      <rect x="176" y="346" width="324" height="16" fill={url("ao")} />

      {before ? <HouseWires /> : null}
      <BoundaryWalls fill={p.boundary} coping={p.coping} />
      {before ? (
        <g>
          <rect x="0" y="540" width="146" height="36" fill={url("damp")} />
          <rect x="830" y="544" width="130" height="32" fill={url("damp")} />
        </g>
      ) : null}
    </svg>
  );
}

export type { HouseVariant };
