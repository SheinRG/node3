/**
 * Numbers for the public worked example (landing + /methodology). Mirrors the estimation
 * engine's conventions: paint = area × coats ÷ coverage × (1 + wastage), rounded up to
 * packs by smallest total volume first, then fewest packs.
 */

export const SAMPLE_WALL = {
  netAreaSqft: 412,
  coats: 2,
  coverageSqftPerLitrePerCoat: 120,
  wastage: 0.05,
  primerCoverageSqftPerLitre: 150,
  paintRatePerLitre: 380,
  primerRatePerLitre: 220,
  labourRatePerSqft: 14,
} as const;

export const PACK_SIZES_LITRE = [1, 4, 10, 20] as const;

export interface PackPlan {
  totalLitres: number;
  packs: Array<{ size: number; count: number }>;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Smallest purchasable volume ≥ `litres`, then the fewest packs that make it. */
export function planPacks(litres: number, sizes: readonly number[] = PACK_SIZES_LITRE): PackPlan {
  const need = Math.max(0, Math.ceil(round2(litres) - 1e-9));
  if (need === 0) return { totalLitres: 0, packs: [] };
  const limit = need + Math.max(...sizes);
  const fewest = new Array<number>(limit + 1).fill(Infinity);
  const lastPack = new Array<number>(limit + 1).fill(0);
  fewest[0] = 0;
  for (let total = 1; total <= limit; total++) {
    for (const size of sizes) {
      if (size <= total && fewest[total - size] + 1 < fewest[total]) {
        fewest[total] = fewest[total - size] + 1;
        lastPack[total] = size;
      }
    }
  }
  let total = need;
  while (total < limit && !Number.isFinite(fewest[total])) total++;
  const counts = new Map<number, number>();
  for (let t = total; t > 0; t -= lastPack[t]) {
    counts.set(lastPack[t], (counts.get(lastPack[t]) ?? 0) + 1);
  }
  const packs = [...counts.entries()]
    .map(([size, count]) => ({ size, count }))
    .sort((a, b) => b.size - a.size);
  return { totalLitres: total, packs };
}

export function describePacks(plan: PackPlan): string {
  return plan.packs.map(({ size, count }) => `${count} × ${size} L`).join(" + ");
}

export function computeWallExample(coats: number = SAMPLE_WALL.coats) {
  const w = SAMPLE_WALL;
  const paintLitres = round2(
    ((w.netAreaSqft * coats) / w.coverageSqftPerLitrePerCoat) * (1 + w.wastage),
  );
  const primerLitres = round2(w.netAreaSqft / w.primerCoverageSqftPerLitre);
  const paintPlan = planPacks(paintLitres);
  const primerPlan = planPacks(primerLitres);
  const paintCost = paintPlan.totalLitres * w.paintRatePerLitre;
  const primerCost = primerPlan.totalLitres * w.primerRatePerLitre;
  const labourCost = w.netAreaSqft * w.labourRatePerSqft;
  const materialCost = paintCost + primerCost;
  return {
    coats,
    paintLitres,
    primerLitres,
    paintPlan,
    primerPlan,
    paintCost,
    primerCost,
    labourCost,
    materialCost,
    subtotal: materialCost + labourCost,
  };
}

export type WallExample = ReturnType<typeof computeWallExample>;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export const formatINR = (n: number) => inr.format(Math.round(n));

export const formatNumber = (n: number, digits = 0) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
