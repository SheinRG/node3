import { MATERIAL_CATEGORY_LABELS, getVariant } from "@/data/materials";
import { REGION_TYPE_META } from "@/data/region-types";
import {
  type Estimate,
  type RegionMeasurement,
  formatINR,
  formatINRRange,
  formatNumber,
  formatRft,
  formatSqft,
} from "@/lib/estimation";
import type { Material } from "@/types/material";
import type { Assignment } from "@/types/project";
import type {
  ReportCosts,
  ReportMaterialNote,
  ReportMaterialRow,
  ReportMeasurementRow,
  ReportQuantityRow,
  ReportRegionRef,
} from "./types";

export const bandText = (pct: number) => `±${formatNumber(pct, 0)}%`;

export interface MaterialTables {
  rows: ReportMaterialRow[];
  notes: ReportMaterialNote[];
  unchanged: string[];
}

/** One row per region that has a valid material in the design, plus per-material notes. */
export function materialTables(
  refs: readonly ReportRegionRef[],
  assignments: Record<string, Assignment>,
  materials: ReadonlyMap<string, Material>,
): MaterialTables {
  const rows: ReportMaterialRow[] = [];
  const notes = new Map<string, ReportMaterialNote>();
  const unchanged: string[] = [];

  for (const ref of refs) {
    const assignment = assignments[ref.id];
    const material = assignment ? materials.get(assignment.materialId) : undefined;
    if (!material || !material.allowedRegionTypes.includes(ref.type)) {
      if (!REGION_TYPE_META[ref.type].isOpening) unchanged.push(ref.label);
      continue;
    }
    const variant = getVariant(material, assignment.variantId) ?? material.variants[0];
    rows.push({
      regionNumber: ref.number,
      regionLabel: ref.label,
      regionColor: ref.color,
      materialName: material.name,
      variantName: variant?.name ?? null,
      swatch: variant?.color ?? "#B8B2A6",
      categoryLabel: MATERIAL_CATEGORY_LABELS[material.category],
      durability: material.durability,
      lifespan: `${material.lifespanYears} years`,
      maintenance: material.maintenance,
    });

    const note = notes.get(material.id) ?? {
      materialName: material.name,
      categoryLabel: MATERIAL_CATEGORY_LABELS[material.category],
      description: material.description,
      suitability: material.suitability,
      variants: [],
      regionLabels: [],
    };
    note.regionLabels.push(ref.label);
    if (variant && !note.variants.some((v) => v.name === variant.name)) {
      note.variants.push({ name: variant.name, color: variant.color });
    }
    notes.set(material.id, note);
  }
  return { rows, notes: [...notes.values()], unchanged };
}

export function measurementRows(
  refs: readonly ReportRegionRef[],
  measurements: readonly RegionMeasurement[],
): ReportMeasurementRow[] {
  const byId = new Map(measurements.map((m) => [m.regionId, m]));
  return refs.flatMap((ref) => {
    const m = byId.get(ref.id);
    if (!m) return [];
    const net =
      m.lengthRft !== null ? `${formatRft(m.lengthRft)} (${formatSqft(m.netAreaSqft)})` : formatSqft(m.netAreaSqft);
    return [
      {
        regionNumber: ref.number,
        regionLabel: ref.label,
        typeLabel: ref.typeLabel,
        color: ref.color,
        gross: formatSqft(m.grossAreaSqft),
        openings: m.openingsSqft > 0 ? formatSqft(m.openingsSqft) : "–",
        net,
        method: m.method,
        band: bandText(m.accuracyPct),
      },
    ];
  });
}

export function quantityRows(estimate: Estimate, refs: readonly ReportRegionRef[]): ReportQuantityRow[] {
  const labels = new Map(refs.map((r) => [r.id, r.label]));
  return estimate.lines.map((line) => {
    const q = line.quantity;
    const f = q.formulas;
    const formulas = [
      ...(f.measure ? [{ label: "Measure", text: f.measure }] : []),
      { label: "Quantity", text: f.quantity },
      ...(f.primer ? [{ label: "Primer", text: f.primer }] : []),
      { label: "Material", text: f.materialCost },
      { label: "Labour", text: f.laborCost },
    ];
    return {
      materialName: line.variantName ? `${line.materialName}, ${line.variantName}` : line.materialName,
      categoryLabel: MATERIAL_CATEGORY_LABELS[line.category],
      regions: line.regionIds.map((id) => labels.get(id) ?? "Region").join(", "),
      measure: q.measureUnit === "rft" ? formatRft(q.measure) : formatSqft(q.measure),
      formulas,
      purchase: q.purchase.summary,
      materialCost: formatINR(line.materialCost),
      laborCost: formatINR(line.laborCost),
      total: formatINR(line.total),
    };
  });
}

export function costTables(estimate: Estimate): ReportCosts {
  const rows = estimate.categories.map((c) => ({
    label: MATERIAL_CATEGORY_LABELS[c.category],
    material: formatINR(c.materialCost),
    labor: formatINR(c.laborCost),
    subtotal: formatINR(c.total),
  }));
  const gst = estimate.gstEnabled
    ? { label: `GST (${formatNumber(estimate.gstPct, 1)}%)`, value: formatINR(estimate.gst) }
    : { label: "GST", value: "Not included" };
  return {
    rows,
    subtotal: {
      label: "Subtotal",
      material: formatINR(estimate.materialTotal),
      labor: formatINR(estimate.laborTotal),
      subtotal: formatINR(estimate.subtotal),
    },
    adjustments: [
      { label: `Contingency (${formatNumber(estimate.contingencyPct, 1)}%)`, value: formatINR(estimate.contingency) },
      gst,
    ],
    grandTotal: formatINR(estimate.grandTotal),
    band: bandText(estimate.accuracyPct),
    range: formatINRRange(estimate.low, estimate.high),
    chart: estimate.categories.map((c) => ({
      label: MATERIAL_CATEGORY_LABELS[c.category],
      material: c.materialCost,
      labor: c.laborCost,
      total: formatINR(c.total),
    })),
  };
}
