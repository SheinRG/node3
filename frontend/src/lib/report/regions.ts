import { REGION_TYPES, REGION_TYPE_META } from "@/data/region-types";
import type { ReportRegionInput, ReportRegionRef } from "./types";

/**
 * Accepted regions, grouped by type (wall, window, door...) like the editor's
 * region list, numbered 1..n. The region map labels and every table use
 * these numbers, so they always agree.
 */
export function numberReportRegions(regions: readonly ReportRegionInput[]): ReportRegionRef[] {
  return regions
    .map((region, index) => ({ region, index }))
    .filter(({ region }) => !region.suggested)
    .sort(
      (a, b) =>
        REGION_TYPES.indexOf(a.region.type) - REGION_TYPES.indexOf(b.region.type) || a.index - b.index,
    )
    .map(({ region }, i) => ({
      id: region.id,
      number: i + 1,
      label: region.label.trim() || REGION_TYPE_META[region.type].label,
      type: region.type,
      typeLabel: REGION_TYPE_META[region.type].label,
      color: REGION_TYPE_META[region.type].color,
    }));
}
