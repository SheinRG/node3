import { REGION_TYPE_META, type RegionType } from "@/data/region-types";

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Next free label for a region type: "Wall 1", "Wall 2"... Uses the highest
 * existing number + 1 so a deleted "Wall 2" never comes back as a duplicate
 * name for a different surface.
 */
export function nextRegionLabel(
  type: RegionType,
  regions: ReadonlyArray<{ type: RegionType; label: string }>,
): string {
  const base = REGION_TYPE_META[type].label;
  const pattern = new RegExp(`^${escapeRegExp(base)} (\\d+)$`);
  let highest = 0;
  for (const region of regions) {
    if (region.type !== type) continue;
    const match = pattern.exec(region.label);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `${base} ${highest + 1}`;
}
