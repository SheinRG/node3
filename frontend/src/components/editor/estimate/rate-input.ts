/** Parsing for the rate and settings number inputs. */

export const MAX_RATE = 100_000;

export type ParsedNumber = { ok: true; value: number } | { ok: false; error: string };

interface ParseOptions {
  min?: number;
  max?: number;
  /** decimals kept (default 2) */
  decimals?: number;
  /** what the value is, for error messages, e.g. "Rate" */
  noun?: string;
}

/**
 * Accepts what people type for money and measures: "1,200", "₹ 450", "3.5".
 * Rejects empty, non-numeric, negative and out-of-range input with a short,
 * human error message.
 */
export function parseNumberInput(text: string, options: ParseOptions = {}): ParsedNumber {
  const { min = 0, max = MAX_RATE, decimals = 2, noun = "Value" } = options;
  const cleaned = text.replace(/[₹,\s]/g, "");
  if (cleaned === "") return { ok: false, error: `Enter a ${noun.toLowerCase()}` };
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return { ok: false, error: "Numbers only" };
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return { ok: false, error: "Numbers only" };
  if (value < 0 && min >= 0) return { ok: false, error: `${noun} can't be negative` };
  if (value < min) return { ok: false, error: `Minimum is ${min}` };
  if (value > max) return { ok: false, error: `Maximum is ${max.toLocaleString("en-IN")}` };
  const factor = 10 ** decimals;
  return { ok: true, value: Math.round(value * factor) / factor };
}

/** Rate input text for a number: no grouping, at most 2 decimals. */
export function rateToText(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/**
 * Override to store for a material after editing one rate. Rates equal to
 * the catalog default are dropped so the "edited" dot only shows real edits;
 * null means "no override left".
 */
export function nextRateOverride(
  defaults: { materialRate: number; laborRate: number },
  current: { materialRate?: number; laborRate?: number } | undefined,
  edit: { field: "materialRate" | "laborRate"; value: number },
): { materialRate?: number; laborRate?: number } | null {
  const merged = { ...current, [edit.field]: edit.value };
  const materialRate =
    merged.materialRate !== undefined && merged.materialRate !== defaults.materialRate
      ? merged.materialRate
      : undefined;
  const laborRate =
    merged.laborRate !== undefined && merged.laborRate !== defaults.laborRate ? merged.laborRate : undefined;
  if (materialRate === undefined && laborRate === undefined) return null;
  return { materialRate, laborRate };
}
