/** Weathering for the "before" state: algae, drip streaks, rising damp, patches, cracks and wires. */

type Streak = [x: number, y: number, w: number, h: number];

const ALGAE: Streak[] = [
  [178, 114, 10, 26], [196, 114, 6, 18], [214, 114, 14, 34], [240, 114, 8, 14],
  [262, 114, 12, 28], [290, 114, 6, 20], [318, 114, 16, 32], [346, 114, 8, 16],
  [372, 114, 10, 24], [396, 114, 6, 12], [444, 114, 12, 30], [474, 114, 8, 22],
  [504, 84, 8, 26], [524, 84, 12, 34], [552, 84, 6, 18], [578, 84, 14, 30],
  [606, 84, 8, 22], [634, 84, 12, 36], [662, 84, 6, 14], [690, 84, 10, 28],
  [720, 84, 14, 32], [750, 84, 8, 20], [774, 84, 12, 30],
];

const DRIPS: Streak[] = [
  [222, 292, 10, 30], [246, 292, 6, 22], [280, 292, 12, 34], [312, 292, 7, 18], [330, 292, 8, 26],
  [398, 261, 6, 14], [432, 261, 5, 12],
  [190, 346, 8, 24], [330, 346, 10, 30], [410, 346, 6, 22],
  [352, 504, 8, 22], [384, 504, 6, 30], [420, 504, 10, 26], [452, 504, 7, 34],
  [512, 350, 10, 42], [762, 350, 10, 36],
  [532, 122, 8, 30], [612, 122, 10, 22], [700, 122, 6, 28], [778, 122, 8, 34],
];

const PATCHES: Array<{ d: string; fill: string; opacity: number }> = [
  { d: "M182 236c10-10 28-8 32 4s-8 20-20 18-18-12-12-22z", fill: "#E8E3D8", opacity: 0.85 },
  { d: "M350 160c16-6 32 0 30 12s-20 14-30 8-8-14 0-20z", fill: "#E8E3D8", opacity: 0.8 },
  { d: "M778 196c-12-2-18 10-12 22 6 10 12 10 14 4z", fill: "#C2BBAC", opacity: 0.5 },
  { d: "M504 254c10-6 14 10 8 22-6 8-12-2-8-22z", fill: "#C2BBAC", opacity: 0.45 },
  { d: "M420 522c14-8 32-2 34 10s-10 14-26 12-14-12-8-22z", fill: "#BDB5A5", opacity: 0.5 },
  { d: "M182 470c8-8 22-6 24 4s-8 14-16 12-12-8-8-16z", fill: "#E8E3D8", opacity: 0.7 },
];

const CRACKS = [
  "M454 352l4 12-3 9 5 13-2 8",
  "M708 124l-3 9 4 7-2 10",
  "M188 476l6 8-2 10 5 9",
  "M760 420l-4 10 3 8",
];

export function HouseWear({ url }: { url: (name: string) => string }) {
  return (
    <g>
      <rect x="168" y="106" width="340" height="456" fill={url("grain")} />
      <rect x="492" y="76" width="308" height="486" fill={url("grain")} />
      <rect x="172" y="114" width="332" height="5" fill="#3B3D31" opacity="0.28" />
      <rect x="496" y="84" width="300" height="5" fill="#3B3D31" opacity="0.28" />
      {ALGAE.map(([x, y, w, h]) => (
        <rect key={`a-${x}-${y}`} x={x} y={y} width={w} height={h} fill={url("algae")} />
      ))}
      {DRIPS.map(([x, y, w, h]) => (
        <rect key={`d-${x}-${y}`} x={x} y={y} width={w} height={h} fill={url("streak")} />
      ))}
      {PATCHES.map(({ d, fill, opacity }) => (
        <path key={d} d={d} fill={fill} opacity={opacity} />
      ))}
      <path
        d="M176 548V518c14-8 24 4 40-4s22 6 40-2 26 8 44 0 20 6 38-2 24 6 42-2 26 8 46 0 22 4 30 0 22 6 44-2V548Z"
        fill={url("damp")}
      />
      <rect x="508" y="514" width="28" height="34" fill={url("damp")} />
      <rect x="756" y="518" width="28" height="30" fill={url("damp")} />
      {CRACKS.map((d) => (
        <path key={d} d={d} stroke="#8C867A" strokeWidth="1" fill="none" />
      ))}
    </g>
  );
}

/** Loose overhead cables: drawn last so they cross the facade like in a real photo. */
export function HouseWires() {
  return (
    <g stroke="#3B3934" strokeWidth="1.6" fill="none">
      <path d="M150 170C260 200 380 202 504 172S700 146 830 150" />
      <path d="M487 184C488 280 486 380 487 440" />
      <path d="M150 182C250 204 330 206 420 192" opacity="0.7" />
    </g>
  );
}
