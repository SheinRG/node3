import type { RegionType } from "@/data/region-types";
import type { Material, MaterialCategory } from "@/types/material";
import type { Assignment, ProjectSettings, RateOverrides } from "@/types/project";
import type { RegionMeasurement } from "./area";
import type { QuantityResult } from "./quantity-types";

/** Public input / output shapes of buildEstimate(). */

export interface EstimateRegion {
  id: string;
  type: RegionType;
  /** unaccepted auto-detected regions are ignored */
  suggested?: boolean;
}

export interface BuildEstimateInput {
  regions: readonly EstimateRegion[];
  measurements: readonly RegionMeasurement[];
  /** the active design; null = nothing assigned yet */
  design: { assignments: Record<string, Assignment> } | null;
  materials: readonly Material[];
  rateOverrides?: RateOverrides | null;
  settings: Partial<ProjectSettings> | null;
  accuracyPct: number;
}

export type IgnoredReason =
  | "missing-region"
  | "suggested-region"
  | "unknown-material"
  | "not-allowed"
  | "not-measured";

export interface IgnoredAssignment {
  regionId: string;
  materialId: string;
  reason: IgnoredReason;
}

/** One purchasable line: a material + variant, summed over its regions. */
export interface EstimateLine {
  /** `${materialId}::${variantId ?? ""}` */
  key: string;
  materialId: string;
  materialName: string;
  variantId: string | null;
  variantName: string | null;
  category: MaterialCategory;
  regionIds: string[];
  /** summed net area (or railing length) of the regions, before the facade multiplier */
  baseMeasure: number;
  rateEdited: { material: boolean; labor: boolean };
  quantity: QuantityResult;
  materialCost: number;
  laborCost: number;
  total: number;
}

export interface CategorySubtotal {
  category: MaterialCategory;
  materialCost: number;
  laborCost: number;
  total: number;
}

/** All money values are whole rupees, so displayed parts add up to totals. */
export interface Estimate {
  lines: EstimateLine[];
  /** categories that have at least one line, in catalog order */
  categories: CategorySubtotal[];
  materialTotal: number;
  laborTotal: number;
  subtotal: number;
  contingencyPct: number;
  contingency: number;
  gstEnabled: boolean;
  gstPct: number;
  /** gstPct of (subtotal + contingency); 0 when GST is disabled */
  gst: number;
  grandTotal: number;
  accuracyPct: number;
  low: number;
  high: number;
  facadeMultiplier: number;
  ignored: IgnoredAssignment[];
}
