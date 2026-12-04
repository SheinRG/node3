export const REGION_TYPES = [
  "wall",
  "window",
  "door",
  "balcony",
  "pillar",
  "parapet",
  "railing",
  "gate",
  "roof_edge",
] as const;

export type RegionType = (typeof REGION_TYPES)[number];

export interface RegionTypeMeta {
  label: string;
  /** outline / chip color in the editor (dark stage friendly) */
  color: string;
  /** openings are subtracted from the wall area they overlap */
  isOpening: boolean;
  /** railings are measured by running length, everything else by area */
  measure: "area" | "length";
  hint: string;
}

export const REGION_TYPE_META: Record<RegionType, RegionTypeMeta> = {
  wall: {
    label: "Wall",
    color: "#E8A33D",
    isOpening: false,
    measure: "area",
    hint: "Main plastered or painted wall surfaces",
  },
  window: {
    label: "Window",
    color: "#5FB3B3",
    isOpening: true,
    measure: "area",
    hint: "Glazed openings, subtracted from walls",
  },
  door: {
    label: "Door",
    color: "#E07A5F",
    isOpening: true,
    measure: "area",
    hint: "Entrance and balcony doors, subtracted from walls",
  },
  balcony: {
    label: "Balcony",
    color: "#B69CE8",
    isOpening: false,
    measure: "area",
    hint: "Visible front face of balcony slabs and fascia",
  },
  pillar: {
    label: "Pillar",
    color: "#E5D3B3",
    isOpening: false,
    measure: "area",
    hint: "Columns; area is multiplied by the number of sides",
  },
  parapet: {
    label: "Parapet",
    color: "#8FBF7F",
    isOpening: false,
    measure: "area",
    hint: "Low wall along the roof or terrace edge",
  },
  railing: {
    label: "Railing",
    color: "#F2C94C",
    isOpening: false,
    measure: "length",
    hint: "Balcony or stair railings, measured in running feet",
  },
  gate: {
    label: "Gate",
    color: "#E58FB3",
    isOpening: true,
    measure: "area",
    hint: "Main gate, subtracted from boundary walls",
  },
  roof_edge: {
    label: "Roof edge",
    color: "#9AA5B1",
    isOpening: false,
    measure: "area",
    hint: "Chajja, fascia and roof overhang edges",
  },
};

export function isOpeningType(type: RegionType): boolean {
  return REGION_TYPE_META[type].isOpening;
}
