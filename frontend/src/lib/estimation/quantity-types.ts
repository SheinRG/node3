import type { QuantityParams, QuantityUnit } from "@/types/material";
import type { PackCount } from "./packs";

/** Public input / output shapes of computeQuantity(). */

export interface QuantityMeasure {
  areaSqft: number;
  lengthRft: number | null;
}

export interface QuantityOptions {
  /** replaces material.materialRate (rate editor) */
  materialRate?: number;
  /** replaces material.laborRate (rate editor) */
  laborRate?: number;
  /** paint coats from project settings; overrides params.coats */
  coats?: number;
  /** "apply the same design to N similar sides" (default 1) */
  facadeMultiplier?: number;
}

export interface Purchase {
  /** whole units bought, in `unit` */
  count: number;
  unit: "litre" | "box" | "sheet" | "sqft" | "rft";
  /** paint only: the pack combination */
  packs: PackCount[];
  /** amount charged at the material rate, in material.materialRateUnit */
  billedQuantity: number;
  /** "2 × 4 L (8 L)", "45 boxes (225 pcs)", "15 sheets", "445.39 sqft" */
  summary: string;
}

export interface PrimerResult {
  litresNeeded: number;
  packs: PackCount[];
  litresPurchased: number;
  ratePerLitre: number;
  cost: number;
}

/** Human-readable "show the math" strings with the actual numbers plugged in. */
export interface QuantityFormulas {
  /** only when the facade multiplier is > 1, e.g. "206.2 sqft × 2 similar sides = 412.4 sqft" */
  measure: string | null;
  quantity: string;
  primer: string | null;
  materialCost: string;
  laborCost: string;
}

export interface QuantityResult {
  kind: QuantityParams["kind"];
  /** measure the maths runs on: after the facade multiplier, rounded to 0.1 */
  measure: number;
  measureUnit: "sqft" | "rft";
  /** required amount in `unit`, wastage included (paint: litres before pack rounding) */
  quantity: number;
  unit: QuantityUnit;
  purchase: Purchase;
  primer: PrimerResult | null;
  materialRate: number;
  laborRate: number;
  /** whole rupees */
  materialCost: number;
  laborCost: number;
  totalCost: number;
  formulas: QuantityFormulas;
}
