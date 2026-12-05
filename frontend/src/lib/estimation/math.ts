/** Small numeric helpers shared by the estimation engine. */

/** Returns `n` when it is a finite number > 0, otherwise 0 (NaN, ±Infinity, negatives). */
export function nonNegative(n: unknown): number {
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;
}

/** Returns `n` when it is a finite number >= 0, otherwise undefined. */
export function validRate(n: unknown): number | undefined {
  return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function roundTo(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

/**
 * Math.ceil that ignores floating-point noise, so that 50 × 1.08
 * (= 54.00000000000001 in IEEE doubles) rounds up to 54, not 55.
 */
export function ceilSafe(n: number): number {
  const result = Math.ceil(n - 1e-9 * Math.max(1, Math.abs(n)));
  return result === 0 ? 0 : result; // Math.ceil(-1e-9) is -0
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function sum(values: readonly number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return total;
}
