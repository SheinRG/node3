import { MATERIAL_CATEGORIES } from "@/data/materials";
import type { Material, MaterialCategory } from "@/types/material";
import type { ProjectSettings, RateOverrides } from "@/types/project";
import type {
  BuildEstimateInput,
  CategorySubtotal,
  Estimate,
  EstimateLine,
  IgnoredAssignment,
  IgnoredReason,
} from "./estimate-types";
import { clamp, nonNegative, sum, validRate } from "./math";
import { computeQuantity } from "./quantities";
import { sanitizeSettings } from "./settings";

export type {
  BuildEstimateInput,
  CategorySubtotal,
  Estimate,
  EstimateLine,
  EstimateRegion,
  IgnoredAssignment,
  IgnoredReason,
} from "./estimate-types";

/** Regions sharing one material + variant, before pricing. */
interface Group {
  material: Material;
  variantId: string | null;
  regionIds: string[];
  measure: number;
}

function lineKey(materialId: string, variantId: string | null): string {
  return `${materialId}::${variantId ?? ""}`;
}

function groupAssignments(input: BuildEstimateInput) {
  const regions = new Map(input.regions.map((r) => [r.id, r]));
  const measured = new Map(input.measurements.map((m) => [m.regionId, m]));
  const materials = new Map(input.materials.map((m) => [m.id, m]));
  const groups = new Map<string, Group>();
  const ignored: IgnoredAssignment[] = [];

  for (const [regionId, assignment] of Object.entries(input.design?.assignments ?? {})) {
    const materialId = typeof assignment?.materialId === "string" ? assignment.materialId : "";
    const skip = (reason: IgnoredReason) => ignored.push({ regionId, materialId, reason });
    const region = regions.get(regionId);
    const material = materials.get(materialId);
    const measurement = measured.get(regionId);
    if (!region) skip("missing-region");
    else if (region.suggested) skip("suggested-region");
    else if (!material) skip("unknown-material");
    else if (!material.allowedRegionTypes.includes(region.type)) skip("not-allowed");
    else if (!measurement) skip("not-measured");
    else {
      const variantId = typeof assignment.variantId === "string" ? assignment.variantId : null;
      const key = lineKey(material.id, variantId);
      const group = groups.get(key) ?? { material, variantId, regionIds: [], measure: 0 };
      group.regionIds.push(regionId);
      group.measure += nonNegative(
        material.params.kind === "railing" ? measurement.lengthRft : measurement.netAreaSqft,
      );
      groups.set(key, group);
    }
  }
  return { groups: [...groups.values()], ignored };
}

function buildLine(group: Group, settings: ProjectSettings, overrides: RateOverrides): EstimateLine {
  const { material, variantId } = group;
  const override = overrides[material.id];
  const materialRate = validRate(override?.materialRate);
  const laborRate = validRate(override?.laborRate);
  const quantity = computeQuantity(
    material,
    { areaSqft: group.measure, lengthRft: group.measure },
    {
      coats: settings.paintCoats,
      facadeMultiplier: settings.facadeMultiplier,
      materialRate,
      laborRate,
    },
  );
  return {
    key: lineKey(material.id, variantId),
    materialId: material.id,
    materialName: material.name,
    variantId,
    variantName: material.variants.find((x) => x.id === variantId)?.name ?? null,
    category: material.category,
    regionIds: group.regionIds,
    baseMeasure: group.measure,
    rateEdited: { material: materialRate !== undefined, labor: laborRate !== undefined },
    quantity,
    materialCost: quantity.materialCost,
    laborCost: quantity.laborCost,
    total: quantity.totalCost,
  };
}

function categoryOrder(category: MaterialCategory): number {
  const idx = MATERIAL_CATEGORIES.indexOf(category);
  return idx === -1 ? MATERIAL_CATEGORIES.length : idx;
}

function subtotalsByCategory(lines: readonly EstimateLine[]): CategorySubtotal[] {
  return MATERIAL_CATEGORIES.flatMap((category) => {
    const inCategory = lines.filter((l) => l.category === category);
    if (inCategory.length === 0) return [];
    const materialCost = sum(inCategory.map((l) => l.materialCost));
    const laborCost = sum(inCategory.map((l) => l.laborCost));
    return [{ category, materialCost, laborCost, total: materialCost + laborCost }];
  });
}

/**
 * Turns the active design's assignments into a priced estimate. Regions that
 * share a material + variant are aggregated and quantities rounded once (as
 * you would actually buy them). Invalid assignments are skipped and listed in
 * `ignored` rather than throwing.
 */
export function buildEstimate(input: BuildEstimateInput): Estimate {
  const settings = sanitizeSettings(input.settings);
  const accuracyPct = clamp(nonNegative(input.accuracyPct), 0, 100);
  const { groups, ignored } = groupAssignments(input);
  const lines = groups
    .map((g) => buildLine(g, settings, input.rateOverrides ?? {}))
    .sort(
      (a, b) =>
        categoryOrder(a.category) - categoryOrder(b.category) ||
        a.materialName.localeCompare(b.materialName) ||
        (a.variantName ?? "").localeCompare(b.variantName ?? ""),
    );

  const materialTotal = sum(lines.map((l) => l.materialCost));
  const laborTotal = sum(lines.map((l) => l.laborCost));
  const subtotal = materialTotal + laborTotal;
  const contingency = Math.round((subtotal * settings.contingencyPct) / 100);
  const gst = settings.gstEnabled
    ? Math.round(((subtotal + contingency) * settings.gstPct) / 100)
    : 0;
  const grandTotal = subtotal + contingency + gst;

  return {
    lines,
    categories: subtotalsByCategory(lines),
    materialTotal,
    laborTotal,
    subtotal,
    contingencyPct: settings.contingencyPct,
    contingency,
    gstEnabled: settings.gstEnabled,
    gstPct: settings.gstPct,
    gst,
    grandTotal,
    accuracyPct,
    low: Math.round(grandTotal * (1 - accuracyPct / 100)),
    high: Math.round(grandTotal * (1 + accuracyPct / 100)),
    facadeMultiplier: settings.facadeMultiplier,
    ignored,
  };
}
