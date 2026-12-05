import type { HousePalette, HouseVariant } from "./house-palette";

const INK = "#1A1A17";
const SLAT_COLORS = ["#9C6B47", "#8D5E3E", "#A67452"];

interface FixtureProps {
  variant: HouseVariant;
  palette: HousePalette;
  url: (name: string) => string;
}

/** Vertical timber slats filling a box, used to screen the water tank and the AC unit. */
function SlatScreen({ x, y, w, h, gap, cap }: { x: number; y: number; w: number; h: number; gap: number; cap: string }) {
  const slats = Array.from({ length: Math.floor((w - 4) / gap) }, (_, i) => x + 3 + i * gap);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#35271C" />
      {slats.map((sx, i) => (
        <rect key={sx} x={sx} y={y + 3} width={gap * 0.64} height={h - 5} fill={SLAT_COLORS[i % 3]} />
      ))}
      <rect x={x - 2} y={y - 3} width={w + 4} height="4" fill={cap} />
    </g>
  );
}

/** Balcony railing: rusty MS bars before, frameless glass with a steel handrail after. */
export function Railing({ variant, url }: Omit<FixtureProps, "palette">) {
  if (variant === "before") {
    const bars = Array.from({ length: 25 }, (_, i) => 514 + i * 11);
    return (
      <g fill="#4A4D48">
        {bars.map((bx) => (
          <rect key={bx} x={bx} y="284" width="2.2" height="41" />
        ))}
        <rect x="508" y="280" width="276" height="4.5" />
        <rect x="508" y="323" width="276" height="3" />
        <g fill="#8A5A3A" opacity="0.65">
          <rect x="560" y="281" width="9" height="2.5" />
          <rect x="690" y="324" width="12" height="2" />
          <rect x="745" y="281" width="6" height="2.5" />
        </g>
        <path d="M598 282h42v30l-5 4-6-3-6 4-6-3-6 4-7-3-6 3Z" fill="#A9786A" />
        <path d="M598 290h42M598 297h42" stroke="#C9A79B" strokeWidth="2" />
      </g>
    );
  }
  const joints = [577, 646, 715];
  return (
    <g>
      <rect x="508" y="284" width="276" height="44" fill={url("rail-glass")} />
      <polygon points="540,284 568,284 536,328 508,328" fill="#FFFFFF" opacity="0.28" />
      <polygon points="680,284 694,284 664,328 650,328" fill="#FFFFFF" opacity="0.22" />
      {joints.map((jx) => (
        <g key={jx}>
          <rect x={jx} y="284" width="1.2" height="44" fill="#FFFFFF" opacity="0.55" />
          <rect x={jx - 2.5} y="290" width="6" height="5" rx="1" fill="#9EA3A5" />
          <rect x={jx - 2.5} y="318" width="6" height="5" rx="1" fill="#9EA3A5" />
        </g>
      ))}
      <rect x="506" y="279" width="280" height="5" rx="2.5" fill="#B4B9BB" />
      <rect x="508" y="279.4" width="276" height="1.4" fill="#FFFFFF" opacity="0.7" />
      <rect x="508" y="327" width="276" height="3" fill="#7F8487" />
    </g>
  );
}

/** Rooftop water tank behind the parapet; screened with slats after. */
export function RoofTank({ variant, palette }: Omit<FixtureProps, "url">) {
  if (variant === "after") {
    return <SlatScreen x={404} y={62} w={80} h={48} gap={7} cap={palette.coping} />;
  }
  return (
    <g>
      <rect x="414" y="66" width="56" height="46" rx="6" fill="#2E2F2C" />
      <path d="M414 78h56M414 89h56M414 100h56" stroke="#454642" strokeWidth="1.5" />
      <ellipse cx="442" cy="67" rx="16" ry="4" fill="#3B3C38" />
      <rect x="418" y="70" width="4" height="38" fill="#FFFFFF" opacity="0.08" />
    </g>
  );
}

/** AC outdoor unit on the upper wall; boxed in timber slats after. */
export function WallUnit({ variant, palette, url }: FixtureProps) {
  if (variant === "after") {
    return <SlatScreen x={384} y={276} w={78} h={46} gap={6} cap={palette.coping} />;
  }
  return (
    <g>
      <path d="M396 318v8h12M450 318v8h-12" stroke="#5E5D57" strokeWidth="2" fill="none" />
      <rect x="388" y="278" width="70" height="40" rx="2" fill="#D7D5CE" stroke="#ACA9A0" />
      <circle cx="409" cy="298" r="14" fill="#4E504C" />
      <circle cx="409" cy="298" r="9" fill="none" stroke="#6A6C67" />
      <circle cx="409" cy="298" r="3" fill="#6A6C67" />
      <path d="M434 286v24M438 286v24M442 286v24M446 286v24M450 286v24" stroke="#A19E95" strokeWidth="1.2" />
      <rect x="452" y="318" width="5" height="30" fill={url("streak")} />
    </g>
  );
}

/** Electricity meter box on the ground floor. */
export function MeterBox({ variant }: { variant: HouseVariant }) {
  const after = variant === "after";
  return (
    <g>
      <rect x="475" y="441" width="24" height="32" fill={INK} opacity="0.15" />
      <rect x="476" y="440" width="22" height="30" rx="1.5" fill={after ? "#2D2E2B" : "#8F8C84"} />
      <rect x="481" y="446" width="12" height="8" fill={after ? "#3E403C" : "#5A5C58"} />
    </g>
  );
}

const LIGHTS: Array<{ x: number; y: number; rx: number; ry: number }> = [
  { x: 207, y: 420, rx: 22, ry: 46 },
  { x: 313, y: 420, rx: 22, ry: 46 },
  { x: 522, y: 372, rx: 18, ry: 40 },
  { x: 770, y: 372, rx: 18, ry: 40 },
];

/** Warm wall-washer sconces, after only. */
export function WallLights({ url }: { url: (name: string) => string }) {
  return (
    <g>
      {LIGHTS.map(({ x, y, rx, ry }) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y + ry * 0.55} rx={rx} ry={ry} fill={url("glow")} />
          <rect x={x - 3} y={y - 6} width="6" height="13" rx="1" fill="#2D2E2B" />
          <rect x={x - 2} y={y + 5} width="4" height="2" fill="#FFE2B0" />
        </g>
      ))}
      <rect x="318" y="452" width="18" height="12" rx="1" fill="#C9A464" />
      <rect x="318" y="452" width="18" height="1.5" fill="#F3DFA8" opacity="0.8" />
    </g>
  );
}
