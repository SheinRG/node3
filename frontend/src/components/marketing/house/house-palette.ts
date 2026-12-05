export type HouseVariant = "before" | "after";

/** Surface fills per state. `pattern:` values resolve to the variant's <pattern> ids. */
export interface HousePalette {
  wallUpperLeft: string;
  wallLowerLeft: string;
  wallUpperRight: string;
  frame: string;
  recess: string;
  porchWall: string;
  pillar: string;
  parapet: string;
  coping: string;
  band: string;
  plinth: string;
  windowFrame: string;
  door: string;
  doorFrame: string;
  boundary: string;
  step: string;
  utilityDoor: string;
}

const BEFORE: HousePalette = {
  wallUpperLeft: "#DBD5C8",
  wallLowerLeft: "#D6D0C2",
  wallUpperRight: "#D9D3C6",
  frame: "#D3CDBF",
  recess: "#C8C1B2",
  porchWall: "#BDB6A7",
  pillar: "#D8D2C5",
  parapet: "#A6A39A",
  coping: "#96938A",
  band: "#D0CABD",
  plinth: "#9E998D",
  windowFrame: "#C9C5BB",
  door: "#7A5B45",
  doorFrame: "#CEC7B9",
  boundary: "#C9C3B6",
  step: "#C8C1B3",
  utilityDoor: "#7B7870",
};

const AFTER: HousePalette = {
  wallUpperLeft: "#BC6A45",
  wallLowerLeft: "pattern:slate",
  wallUpperRight: "#ECE5D8",
  frame: "#2D2E2B",
  recess: "pattern:wood",
  porchWall: "pattern:slate",
  pillar: "pattern:slate-fine",
  parapet: "#EEE8DC",
  coping: "#2D2E2B",
  band: "#EFE9DD",
  plinth: "#43474A",
  windowFrame: "#2B2C29",
  door: "pattern:wood-door",
  doorFrame: "#2D2E2B",
  boundary: "pattern:brick",
  step: "#5C6164",
  utilityDoor: "#2D2E2B",
};

export function paletteFor(variant: HouseVariant, prefix: string): HousePalette {
  const raw = variant === "after" ? AFTER : BEFORE;
  const resolved = { ...raw };
  for (const key of Object.keys(resolved) as Array<keyof HousePalette>) {
    const value = resolved[key];
    if (value.startsWith("pattern:")) {
      resolved[key] = `url(#${prefix}-${value.slice("pattern:".length)})`;
    }
  }
  return resolved;
}
