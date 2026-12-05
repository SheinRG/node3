import { MATERIAL_CATEGORY_LABELS } from "@/data/materials";
import type { CategorySubtotal } from "@/lib/estimation";
import type { MaterialCategory } from "@/types/material";
import { sharePct } from "./estimate-math";

/**
 * One fixed hue per category (color follows the category everywhere, never
 * its rank). Earthy but saturated enough to pass the colorblind-separation
 * checks of the dataviz palette validator, in catalog order.
 */
export const CATEGORY_COLORS: Record<MaterialCategory, string> = {
  paint: "#c2410c",
  texture: "#0d8a78",
  stone: "#b98300",
  tile: "#7050c4",
  panel: "#d0508a",
  railing: "#4a8a22",
};

/** Labour segments use the category hue at this opacity; material is solid. */
export const LABOUR_OPACITY = 0.4;

export interface CategoryDatum {
  category: MaterialCategory;
  name: string;
  color: string;
  /** whole rupees */
  value: number;
  material: number;
  labour: number;
  /** share of the subtotal, 0..100 */
  pct: number;
}

/** Categories with a non-zero cost, in catalog order, for the donut and the stacked bars. */
export function categoryChartData(categories: readonly CategorySubtotal[]): CategoryDatum[] {
  const total = categories.reduce((sum, c) => sum + c.total, 0);
  return categories
    .filter((c) => c.total > 0)
    .map((c) => ({
      category: c.category,
      name: MATERIAL_CATEGORY_LABELS[c.category],
      color: CATEGORY_COLORS[c.category],
      value: c.total,
      material: c.materialCost,
      labour: c.laborCost,
      pct: sharePct(c.total, total),
    }));
}

/** Largest categories first, for the compact summary list. */
export function topCategories(data: readonly CategoryDatum[], limit = 3): CategoryDatum[] {
  return [...data].sort((a, b) => b.value - a.value).slice(0, limit);
}

/** Screen-reader summary of a chart, e.g. "Paint ₹42,000 (60%), Stone cladding ₹28,000 (40%)". */
export function describeShares(data: readonly CategoryDatum[], format: (n: number) => string): string {
  if (data.length === 0) return "No costs yet";
  return data.map((d) => `${d.name} ${format(d.value)} (${d.pct}%)`).join(", ");
}
