import type { HouseVariant } from "./house-palette";

const INK = "#1A1A17";

/** Ledgestone courses: [x, y, width, height, fill] inside a 120 × 48 tile. */
const SLATE_STONES: Array<[number, number, number, number, string]> = [
  [0.75, 0.75, 33, 9.5, "#697073"],
  [35, 0.75, 44, 9.5, "#596063"],
  [80.25, 0.75, 39, 9.5, "#747B7E"],
  [0.75, 11.5, 19, 12.5, "#545B5E"],
  [21, 11.5, 43, 12.5, "#6D7477"],
  [65.25, 11.5, 32.5, 12.5, "#60676A"],
  [99, 11.5, 20.25, 12.5, "#7A8184"],
  [0.75, 25.25, 45, 8, "#737A7D"],
  [47, 25.25, 41, 8, "#5C6366"],
  [89.25, 25.25, 30, 8, "#676E71"],
  [0.75, 34.5, 27, 12.75, "#5E6569"],
  [29, 34.5, 29, 12.75, "#767D80"],
  [59.25, 34.5, 45, 12.75, "#565D60"],
  [105.5, 34.5, 13.75, 12.75, "#6B7275"],
];

function SlateTile() {
  return (
    <>
      <rect width="120" height="48" fill="#3A3F42" />
      {SLATE_STONES.map(([x, y, w, h, fill]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width={w} height={h} fill={fill} />
          <rect x={x} y={y} width={w} height="1.2" fill="#FFFFFF" opacity="0.14" />
        </g>
      ))}
    </>
  );
}

const PLANKS: Array<[number, string]> = [
  [0, "#9C6B47"],
  [10, "#8D5E3E"],
  [20, "#A67452"],
];

function WoodTile() {
  return (
    <>
      <rect width="30" height="180" fill="#57381F" />
      {PLANKS.map(([x, fill]) => (
        <g key={x}>
          <rect x={x} width="9.3" height="180" fill={fill} />
          <path
            d={`M${x + 2.6} 0 C${x + 4} 46 ${x + 1.6} 96 ${x + 3.2} 180 M${x + 6.4} 0 C${x + 5.2} 60 ${x + 7.6} 118 ${x + 6} 180`}
            stroke="#6B4127"
            strokeWidth="0.7"
            fill="none"
            opacity="0.4"
          />
          <rect x={x} width="1" height="180" fill="#FFFFFF" opacity="0.1" />
        </g>
      ))}
      <ellipse cx="14.6" cy="72" rx="1.5" ry="3.2" fill="#6B4127" opacity="0.45" />
      <ellipse cx="24.4" cy="138" rx="1.2" ry="2.6" fill="#6B4127" opacity="0.4" />
    </>
  );
}

const GRAIN_DOTS: Array<[number, number, number, string, number]> = [
  [3, 5, 0.7, INK, 0.08],
  [11, 2, 0.5, "#FFFFFF", 0.2],
  [17, 9, 0.6, INK, 0.07],
  [6, 15, 0.5, "#FFFFFF", 0.16],
  [20, 19, 0.7, INK, 0.06],
  [13, 21, 0.4, INK, 0.09],
  [22, 4, 0.4, "#FFFFFF", 0.14],
  [9, 10, 0.5, INK, 0.06],
];

function VerticalFade({ id, color, from, to = 0 }: { id: string; color: string; from: number; to?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={color} stopOpacity={from} />
      <stop offset="1" stopColor={color} stopOpacity={to} />
    </linearGradient>
  );
}

/** Gradients and material patterns. Every id is prefixed so both variants can live on one page. */
export function HouseDefs({ prefix, variant }: { prefix: string; variant: HouseVariant }) {
  const id = (name: string) => `${prefix}-${name}`;
  const after = variant === "after";
  return (
    <defs>
      <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D5DCD9" />
        <stop offset="0.6" stopColor="#EAE9E3" />
        <stop offset="1" stopColor="#F4F0E8" />
      </linearGradient>
      <radialGradient id={id("sun")}>
        <stop offset="0" stopColor="#FFF8EC" stopOpacity="0.95" />
        <stop offset="1" stopColor="#FFF8EC" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={id("ground")} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#D8D1C4" />
        <stop offset="1" stopColor="#CBC3B5" />
      </linearGradient>
      <linearGradient id={id("light")} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.14" />
        <stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0" />
        <stop offset="1" stopColor={INK} stopOpacity="0.12" />
      </linearGradient>
      <VerticalFade id={id("ao")} color={INK} from={0.22} />
      <VerticalFade id={id("contact")} color={INK} from={0.24} />
      <VerticalFade id={id("porch")} color={INK} from={0.5} to={0.2} />
      <linearGradient id={id("glass")} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={after ? "#4D6367" : "#7B8988"} />
        <stop offset="0.55" stopColor={after ? "#8CA3A5" : "#97A29E"} />
        <stop offset="1" stopColor={after ? "#B7C5C1" : "#A9B1AC"} />
      </linearGradient>

      {after ? (
        <>
          <pattern id={id("slate")} width="120" height="48" patternUnits="userSpaceOnUse">
            <SlateTile />
          </pattern>
          <pattern
            id={id("slate-fine")}
            width="120"
            height="48"
            patternUnits="userSpaceOnUse"
            patternTransform="scale(0.6)"
          >
            <SlateTile />
          </pattern>
          <pattern id={id("wood")} width="30" height="180" patternUnits="userSpaceOnUse">
            <WoodTile />
          </pattern>
          <pattern
            id={id("wood-door")}
            width="30"
            height="180"
            patternUnits="userSpaceOnUse"
            patternTransform="translate(224 0) scale(0.8)"
          >
            <WoodTile />
          </pattern>
          <pattern id={id("brick")} width="48" height="16" patternUnits="userSpaceOnUse">
            <rect width="48" height="16" fill="#D3C8B8" />
            <rect x="0.75" y="0.75" width="22.5" height="6.5" fill="#AE583B" />
            <rect x="24.75" y="0.75" width="22.5" height="6.5" fill="#B8663F" />
            <rect x="-11.25" y="8.75" width="22.5" height="6.5" fill="#A3513A" />
            <rect x="12.75" y="8.75" width="22.5" height="6.5" fill="#B25F43" />
            <rect x="36.75" y="8.75" width="22.5" height="6.5" fill="#A3513A" />
          </pattern>
          <radialGradient id={id("glow")}>
            <stop offset="0" stopColor="#FFD9A0" stopOpacity="0.7" />
            <stop offset="1" stopColor="#FFD9A0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id("warm")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.35" stopColor="#F0C38A" stopOpacity="0" />
            <stop offset="1" stopColor="#F0C38A" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient id={id("rail-glass")} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D7E6E3" stopOpacity="0.5" />
            <stop offset="1" stopColor="#A9C3C1" stopOpacity="0.3" />
          </linearGradient>
        </>
      ) : (
        <>
          <pattern id={id("grain")} width="24" height="24" patternUnits="userSpaceOnUse">
            {GRAIN_DOTS.map(([cx, cy, r, fill, opacity]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} fill={fill} opacity={opacity} />
            ))}
          </pattern>
          <VerticalFade id={id("streak")} color="#574F3E" from={0.34} />
          <VerticalFade id={id("algae")} color="#3B3D31" from={0.5} />
          <VerticalFade id={id("damp")} color="#6A6049" from={0} to={0.26} />
        </>
      )}
    </defs>
  );
}
