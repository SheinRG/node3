/**
 * Shared vocabulary with the frontend (frontend/src/data/region-types.ts and
 * frontend/src/types/material.ts). Keep these lists in sync.
 */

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

export function isRegionType(value: string): value is RegionType {
  return (REGION_TYPES as readonly string[]).includes(value);
}

export const MATERIAL_CATEGORIES = [
  "paint",
  "texture",
  "stone",
  "tile",
  "panel",
  "railing",
] as const;

export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number];
