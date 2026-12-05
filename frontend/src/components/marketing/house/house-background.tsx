const INK = "#1A1A17";

/** Canopy blobs for the neem tree on the left: [cx, cy, r]. */
const CANOPY: Array<[number, number, number]> = [
  [58, 384, 50],
  [108, 360, 56],
  [140, 404, 40],
  [82, 420, 44],
  [36, 414, 34],
  [124, 318, 34],
  [70, 330, 36],
];

/** Palm fronds radiating from the crown at (872, 300). */
const FRONDS = [
  "M872 300 C842 276 806 282 780 310 C812 292 846 292 872 304Z",
  "M872 300 C850 262 818 248 790 254 C822 262 848 278 870 304Z",
  "M872 300 C876 262 900 238 928 236 C904 250 886 272 874 304Z",
  "M872 300 C904 282 940 290 960 318 C934 302 902 298 874 306Z",
  "M872 300 C896 316 914 346 912 378 C904 350 888 328 870 308Z",
  "M872 300 C848 316 830 344 830 372 C840 346 856 326 874 308Z",
];

/** Sky, neighbours, trees and ground. Identical in both variants so only the house changes. */
export function HouseBackground({ url }: { url: (name: string) => string }) {
  return (
    <g>
      <rect width="960" height="566" fill={url("sky")} />
      <circle cx="170" cy="40" r="320" fill={url("sun")} />
      <ellipse cx="704" cy="58" rx="124" ry="12" fill="#FFFFFF" opacity="0.55" />
      <ellipse cx="642" cy="74" rx="70" ry="7" fill="#FFFFFF" opacity="0.4" />
      <ellipse cx="318" cy="38" rx="92" ry="9" fill="#FFFFFF" opacity="0.45" />

      <path d="M0 300H96V284H152V566H0Z" fill="#E1DCD2" />
      <path d="M806 250H898V234H960V566H806Z" fill="#E1DCD2" />
      {[318, 372, 426].map((y) => (
        <g key={y} fill="#D6D0C4">
          <rect x="18" y={y} width="26" height="30" />
          <rect x="62" y={y} width="26" height="30" />
          <rect x="828" y={y - 40} width="24" height="30" />
          <rect x="868" y={y - 40} width="24" height="30" />
        </g>
      ))}

      <path
        d="M90 530C92 486 86 450 96 404M96 440C110 420 124 410 132 396M92 470C76 452 62 446 50 440"
        stroke="#6B5A4A"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      {CANOPY.map(([cx, cy, r]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={r} fill="#6C886B" />
          <circle cx={cx + r * 0.22} cy={cy + r * 0.24} r={r * 0.72} fill="#58745A" opacity="0.55" />
          <circle cx={cx - r * 0.28} cy={cy - r * 0.3} r={r * 0.45} fill="#89A387" opacity="0.6" />
        </g>
      ))}

      <path
        d="M906 548C903 476 893 384 872 300"
        stroke="#8B7B67"
        strokeWidth="9"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M899 520h14M897 480h13M893 440h12M889 400h11M884 360h10M878 330h9"
        stroke="#6F604F"
        strokeWidth="1.4"
        opacity="0.6"
      />
      {FRONDS.map((d) => (
        <path key={d} d={d} fill="#5E7C5E" />
      ))}
      <circle cx="872" cy="302" r="6" fill="#6B5A4A" />

      <rect y="560" width="960" height="80" fill={url("ground")} />
      <path d="M500 562H792L846 640H446Z" fill="#E3DDD1" />
      <path d="M212 562H308L320 640H200Z" fill="#E5DFD3" />
      <path
        d="M0 586H960M0 610H960M0 630H960M560 562L534 640M646 562L646 640M732 562L758 640"
        stroke="#C6BEAF"
        strokeWidth="1"
        opacity="0.55"
      />
      <rect x="160" y="560" width="650" height="18" fill={url("contact")} />
      <rect x="0" y="576" width="170" height="10" fill={url("contact")} opacity="0.8" />
      <rect x="804" y="576" width="156" height="10" fill={url("contact")} opacity="0.8" />
      <rect x="0" y="560" width="960" height="1" fill={INK} opacity="0.08" />
    </g>
  );
}

/** Low compound walls at the plot edges; sit in front of the house. */
export function BoundaryWalls({ fill, coping }: { fill: string; coping: string }) {
  return (
    <g>
      <rect x="0" y="502" width="146" height="74" fill={fill} />
      <rect x="0" y="496" width="146" height="7" fill={coping} />
      <rect x="140" y="486" width="28" height="92" fill={fill} />
      <rect x="136" y="479" width="36" height="8" fill={coping} />
      <rect x="160" y="487" width="8" height="91" fill={INK} opacity="0.12" />

      <rect x="830" y="502" width="130" height="74" fill={fill} />
      <rect x="830" y="496" width="130" height="7" fill={coping} />
      <rect x="806" y="486" width="28" height="92" fill={fill} />
      <rect x="802" y="479" width="36" height="8" fill={coping} />
      <rect x="826" y="487" width="8" height="91" fill={INK} opacity="0.12" />
    </g>
  );
}
