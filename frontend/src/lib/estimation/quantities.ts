import type { Material, QuantityParams, RateUnit } from "@/types/material";
import { formatINR, formatNumber, formatRate, formatRft, formatSqft } from "./format";
import { ceilSafe, nonNegative, roundTo, validRate } from "./math";
import { describePacks, optimalPacks, type PackCount } from "./packs";
import type {
  Purchase,
  QuantityFormulas,
  QuantityMeasure,
  QuantityOptions,
  QuantityResult,
} from "./quantity-types";

export type {
  PrimerResult,
  Purchase,
  QuantityFormulas,
  QuantityMeasure,
  QuantityOptions,
  QuantityResult,
} from "./quantity-types";

interface Ctx {
  measure: number;
  measureText: string;
  wastageFactor: number;
  factorText: string;
  materialRate: number;
  materialRateText: string;
}

type KindResult = Pick<QuantityResult, "quantity" | "purchase" | "primer" | "materialCost"> & {
  formulas: Pick<QuantityFormulas, "quantity" | "primer" | "materialCost">;
};

type ParamsOf<K extends QuantityParams["kind"]> = Extract<QuantityParams, { kind: K }>;

const num = (n: number) => formatNumber(n, 2);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const unitText = (unit: RateUnit) => (unit === "litre" ? "L" : unit);

function purchase(p: Omit<Purchase, "packs"> & { packs?: PackCount[] }): Purchase {
  return { ...p, packs: p.packs ?? [] };
}

function paintQuantity(ctx: Ctx, params: ParamsOf<"paint">, coatsOverride?: number): KindResult {
  const coats = Math.max(1, Math.round(nonNegative(coatsOverride) || nonNegative(params.coats) || 1));
  const coverage = nonNegative(params.coverageSqftPerLitrePerCoat);
  const litres = coverage > 0 ? ((ctx.measure * coats) / coverage) * ctx.wastageFactor : 0;
  const paint = optimalPacks(litres, params.packSizesLitre);

  const primerCoverage = nonNegative(params.primerCoverageSqftPerLitre);
  const primerLitres = primerCoverage > 0 ? ctx.measure / primerCoverage : 0;
  const primer = optimalPacks(primerLitres, params.packSizesLitre);
  const primerRate = nonNegative(params.primerRatePerLitre);

  const primerCost = primer.totalLitres * primerRate;
  const materialCost = Math.round(paint.totalLitres * ctx.materialRate + primerCost);
  return {
    quantity: litres,
    purchase: purchase({
      count: paint.totalLitres,
      unit: "litre",
      packs: paint.packs,
      billedQuantity: paint.totalLitres,
      summary: describePacks(paint),
    }),
    primer: {
      litresNeeded: primerLitres,
      packs: primer.packs,
      litresPurchased: primer.totalLitres,
      ratePerLitre: primerRate,
      cost: Math.round(primerCost),
    },
    materialCost,
    formulas: {
      quantity: `${ctx.measureText} × ${plural(coats, "coat")} ÷ ${num(coverage)} sqft/L × ${ctx.factorText} = ${num(litres)} L → ${describePacks(paint)}`,
      primer: `${ctx.measureText} ÷ ${num(primerCoverage)} sqft/L = ${num(primerLitres)} L → ${describePacks(primer)}`,
      materialCost: `${paint.totalLitres} L × ${ctx.materialRateText} + ${primer.totalLitres} L primer × ${formatRate(primerRate, "L")} = ${formatINR(materialCost)}`,
    },
  };
}

/** Texture finishes and stone cladding: billed per sqft including wastage. */
function areaQuantity(ctx: Ctx, unit: "sqft" | "rft"): KindResult {
  const amount = roundTo(ctx.measure * ctx.wastageFactor, 2);
  const materialCost = Math.round(amount * ctx.materialRate);
  return {
    quantity: amount,
    purchase: purchase({ count: amount, unit, billedQuantity: amount, summary: `${num(amount)} ${unit}` }),
    primer: null,
    materialCost,
    formulas: {
      quantity: `${ctx.measureText} × ${ctx.factorText} = ${num(amount)} ${unit}`,
      primer: null,
      materialCost: `${num(amount)} ${unit} × ${ctx.materialRateText} = ${formatINR(materialCost)}`,
    },
  };
}

function tileQuantity(ctx: Ctx, params: ParamsOf<"tile">): KindResult {
  const tileArea = nonNegative(params.tileWidthFt) * nonNegative(params.tileHeightFt);
  const perBox = Math.max(1, Math.round(nonNegative(params.piecesPerBox)));
  const exact = tileArea > 0 ? (ctx.measure / tileArea) * ctx.wastageFactor : 0;
  const pieces = ceilSafe(exact);
  const boxes = Math.ceil(pieces / perBox);
  const billedSqft = boxes * perBox * tileArea;
  const materialCost = Math.round(billedSqft * ctx.materialRate);
  return {
    quantity: pieces,
    purchase: purchase({
      count: boxes,
      unit: "box",
      billedQuantity: billedSqft,
      summary: `${boxes} ${boxes === 1 ? "box" : "boxes"} (${boxes * perBox} pcs)`,
    }),
    primer: null,
    materialCost,
    formulas: {
      quantity: `${ctx.measureText} ÷ ${num(tileArea)} sqft/tile × ${ctx.factorText} = ${num(exact)} → ${pieces} pcs → ${boxes} ${boxes === 1 ? "box" : "boxes"} of ${perBox}`,
      primer: null,
      materialCost: `${boxes} ${boxes === 1 ? "box" : "boxes"} × ${perBox} pcs × ${num(tileArea)} sqft × ${ctx.materialRateText} = ${formatINR(materialCost)}`,
    },
  };
}

function sheetQuantity(ctx: Ctx, params: ParamsOf<"sheet">): KindResult {
  const sheetArea = nonNegative(params.sheetWidthFt) * nonNegative(params.sheetHeightFt);
  const exact = sheetArea > 0 ? (ctx.measure * ctx.wastageFactor) / sheetArea : 0;
  const sheets = ceilSafe(exact);
  const materialCost = Math.round(sheets * sheetArea * ctx.materialRate);
  return {
    quantity: sheets,
    purchase: purchase({
      count: sheets,
      unit: "sheet",
      billedQuantity: sheets * sheetArea,
      summary: plural(sheets, "sheet"),
    }),
    primer: null,
    materialCost,
    formulas: {
      quantity: `${ctx.measureText} × ${ctx.factorText} ÷ ${num(sheetArea)} sqft/sheet = ${num(exact)} → ${plural(sheets, "sheet")}`,
      primer: null,
      materialCost: `${plural(sheets, "sheet")} × ${num(sheetArea)} sqft × ${ctx.materialRateText} = ${formatINR(materialCost)}`,
    },
  };
}

function kindQuantity(ctx: Ctx, params: QuantityParams, coats?: number): KindResult {
  switch (params.kind) {
    case "paint":
      return paintQuantity(ctx, params, coats);
    case "area":
      return areaQuantity(ctx, "sqft");
    case "tile":
      return tileQuantity(ctx, params);
    case "sheet":
      return sheetQuantity(ctx, params);
    case "railing":
      return areaQuantity(ctx, "rft");
  }
}

/**
 * Quantity and cost of one material over one measure. Railings use
 * `lengthRft`, everything else `areaSqft`. Invalid inputs (negative, NaN,
 * Infinity) are treated as 0 and produce zero quantities, never a throw.
 * Labor is charged on the measure itself (no wastage on labor).
 */
export function computeQuantity(
  material: Material,
  measure: QuantityMeasure,
  opts: QuantityOptions = {},
): QuantityResult {
  const byLength = material.params.kind === "railing";
  const format = byLength ? formatRft : formatSqft;
  const multiplier = Math.max(1, Math.round(nonNegative(opts.facadeMultiplier) || 1));
  // Rounded to 0.1 so every number shown in the formulas reproduces the result.
  const base = roundTo(nonNegative(byLength ? measure.lengthRft : measure.areaSqft), 1);
  const total = roundTo(base * multiplier, 1);
  const wastageFactor = 1 + nonNegative(material.wastagePct) / 100;
  const materialRate = validRate(opts.materialRate) ?? nonNegative(material.materialRate);
  const laborRate = validRate(opts.laborRate) ?? nonNegative(material.laborRate);

  const ctx: Ctx = {
    measure: total,
    measureText: format(total),
    wastageFactor,
    factorText: formatNumber(wastageFactor, 3),
    materialRate,
    materialRateText: formatRate(materialRate, unitText(material.materialRateUnit)),
  };
  const result = kindQuantity(ctx, material.params, opts.coats);
  const laborCost = Math.round(total * laborRate);

  return {
    kind: material.params.kind,
    measure: total,
    measureUnit: byLength ? "rft" : "sqft",
    quantity: result.quantity,
    unit: material.quantityUnit,
    purchase: result.purchase,
    primer: result.primer,
    materialRate,
    laborRate,
    materialCost: result.materialCost,
    laborCost,
    totalCost: result.materialCost + laborCost,
    formulas: {
      measure: multiplier > 1 ? `${format(base)} × ${multiplier} similar sides = ${format(total)}` : null,
      ...result.formulas,
      laborCost: `${ctx.measureText} × ${formatRate(laborRate, unitText(material.laborRateUnit))} = ${formatINR(laborCost)}`,
    },
  };
}
