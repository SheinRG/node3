import { ceilSafe, nonNegative } from "./math";

export interface PackCount {
  sizeLitres: number;
  count: number;
}

export interface PackPlan {
  /** largest pack size first */
  packs: PackCount[];
  totalLitres: number;
  packCount: number;
}

export const DEFAULT_PACK_SIZES_LITRE: readonly number[] = [1, 4, 10, 20];

/** Above this many litres the DP table would be wasteful; use largest packs only. */
const MAX_DP_LITRES = 100_000;
const UNREACHABLE = 2 ** 30;

/** Positive whole-litre sizes, unique, largest first. Falls back to [1]. */
function sanitizeSizes(sizes: readonly number[]): number[] {
  const valid = sizes.filter((s) => Number.isFinite(s) && s >= 1).map((s) => Math.round(s));
  const unique = [...new Set(valid)].sort((a, b) => b - a);
  return unique.length > 0 ? unique : [1];
}

function toPlan(counts: Map<number, number>): PackPlan {
  const packs = [...counts.entries()]
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => b - a)
    .map(([sizeLitres, count]) => ({ sizeLitres, count }));
  return {
    packs,
    totalLitres: packs.reduce((s, p) => s + p.sizeLitres * p.count, 0),
    packCount: packs.reduce((s, p) => s + p.count, 0),
  };
}

/**
 * Cheapest way to buy at least `litresNeeded`: the minimum total litres
 * (all litres cost the same), ties broken by the fewest packs.
 * Unbounded-knapsack DP over whole litres: fewest[t] = min packs summing to t.
 * The optimal total is always < target + largest pack (otherwise one pack
 * could be dropped), which bounds the table.
 */
export function optimalPacks(
  litresNeeded: number,
  packSizes: readonly number[] = DEFAULT_PACK_SIZES_LITRE,
): PackPlan {
  const sizes = sanitizeSizes(packSizes);
  const target = ceilSafe(nonNegative(litresNeeded));
  if (target <= 0) return { packs: [], totalLitres: 0, packCount: 0 };

  const largest = sizes[0];
  if (target > MAX_DP_LITRES) {
    return toPlan(new Map([[largest, Math.ceil(target / largest)]]));
  }

  // A multiple of the largest pack always lies in [target, limit], so the
  // search below is guaranteed to find a reachable total.
  const limit = target + largest - 1;
  const fewest = new Int32Array(limit + 1).fill(UNREACHABLE);
  const lastPack = new Int32Array(limit + 1);
  fewest[0] = 0;
  for (let t = 1; t <= limit; t++) {
    for (const size of sizes) {
      if (size <= t && fewest[t - size] + 1 < fewest[t]) {
        fewest[t] = fewest[t - size] + 1;
        lastPack[t] = size;
      }
    }
  }

  let total = target;
  while (total < limit && fewest[total] === UNREACHABLE) total++;
  const counts = new Map<number, number>();
  for (let t = total; t > 0; t -= lastPack[t]) {
    counts.set(lastPack[t], (counts.get(lastPack[t]) ?? 0) + 1);
  }
  return toPlan(counts);
}

/** "2 × 4 L (8 L)", "1 × 10 L + 1 × 1 L (11 L)", "nothing to buy" */
export function describePacks(plan: PackPlan): string {
  if (plan.packs.length === 0) return "nothing to buy";
  const parts = plan.packs.map((p) => `${p.count} × ${p.sizeLitres} L`);
  return `${parts.join(" + ")} (${plan.totalLitres} L)`;
}
