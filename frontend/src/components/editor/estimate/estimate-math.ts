import {
  formatINR,
  formatNumber,
  formatRft,
  formatSqft,
  type Estimate,
  type EstimateLine,
  type IgnoredReason,
  type RegionMeasurement,
} from "@/lib/estimation";

/** "Show the math" strings for the totals block, with the actual numbers plugged in. */
export interface TotalsMath {
  subtotal: string;
  contingency: string;
  gst: string | null;
  grandTotal: string;
  band: string;
}

type TotalsInput = Pick<
  Estimate,
  | "materialTotal"
  | "laborTotal"
  | "subtotal"
  | "contingencyPct"
  | "contingency"
  | "gstEnabled"
  | "gstPct"
  | "gst"
  | "grandTotal"
  | "accuracyPct"
  | "low"
  | "high"
>;

const pct = (n: number) => `${formatNumber(n, 2)}%`;

export function totalsMath(e: TotalsInput): TotalsMath {
  const base = e.subtotal + e.contingency;
  return {
    subtotal: `${formatINR(e.materialTotal)} materials + ${formatINR(e.laborTotal)} labour = ${formatINR(e.subtotal)}`,
    contingency: `${formatINR(e.subtotal)} × ${pct(e.contingencyPct)} = ${formatINR(e.contingency)}`,
    gst: e.gstEnabled
      ? `(${formatINR(e.subtotal)} + ${formatINR(e.contingency)}) × ${pct(e.gstPct)} = ${formatINR(e.gst)}`
      : null,
    grandTotal: e.gstEnabled
      ? `${formatINR(e.subtotal)} + ${formatINR(e.contingency)} + ${formatINR(e.gst)} GST = ${formatINR(e.grandTotal)}`
      : `${formatINR(base)} (GST off) = ${formatINR(e.grandTotal)}`,
    band: `${formatINR(e.grandTotal)} ± ${pct(e.accuracyPct)} = ${formatINR(e.low)} to ${formatINR(e.high)}`,
  };
}

/** Whole-number share of `part` in `total` (0 when total is 0). */
export function sharePct(part: number, total: number): number {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

/** Material vs labour split; the two percentages always add up to 100 (or both 0). */
export function costSplit(materialTotal: number, laborTotal: number) {
  const total = materialTotal + laborTotal;
  const materialPct = sharePct(materialTotal, total);
  return { materialPct, laborPct: total > 0 ? 100 - materialPct : 0 };
}

export const IGNORED_REASON_COPY: Record<IgnoredReason, string> = {
  "missing-region": "The region was deleted, so its material is not priced.",
  "suggested-region": "This is an unaccepted suggestion. Accept it in the Regions step to price it.",
  "unknown-material": "This material is no longer in the catalog. Pick another one.",
  "not-allowed": "This material can't be used on this kind of region. Pick a suitable one.",
  "not-measured": "This region couldn't be measured. Redraw its outline in the Regions step.",
};

export interface AccuracyInfo {
  tone: "good" | "warn";
  label: string;
  explanation: string;
}

/** Badge copy for the ± band, from how the scale was set up. */
export function accuracyInfo(input: {
  accuracyPct: number;
  perspectiveApplied: boolean;
  crossCheckWarn: boolean;
}): AccuracyInfo {
  const band = `±${formatNumber(input.accuracyPct, 0)}%`;
  if (input.crossCheckWarn) {
    return {
      tone: "warn",
      label: `${band} · scales disagree`,
      explanation:
        "Your reference line and the known facade width disagree by more than 15%, so the band is widened. Re-check both in the Scale step.",
    };
  }
  if (!input.perspectiveApplied) {
    return {
      tone: "warn",
      label: `${band} · no perspective`,
      explanation:
        "Perspective correction was skipped, so areas are measured on the tilted photo. Set the 4 facade corners in the Scale step to tighten the band to ±10%.",
    };
  }
  return {
    tone: "good",
    label: `${band} · calibrated`,
    explanation:
      "Perspective corrected and scaled from your reference measurement. Remaining error comes from mask edges and the reference itself.",
  };
}

/** "Wall 1 206.2 sqft + Wall 2 100 sqft = 306.2 sqft": where a line's measure comes from. */
export function measureBreakdown(
  line: Pick<EstimateLine, "regionIds" | "baseMeasure"> & { quantity: Pick<EstimateLine["quantity"], "measureUnit"> },
  labelOf: (regionId: string) => string,
  measurementOf: (regionId: string) => RegionMeasurement | undefined,
): string {
  const rft = line.quantity.measureUnit === "rft";
  const fmt = rft ? formatRft : formatSqft;
  const parts = line.regionIds.map((id) => {
    const m = measurementOf(id);
    return `${labelOf(id)} ${fmt((rft ? m?.lengthRft : m?.netAreaSqft) ?? 0)}`;
  });
  if (parts.length === 1) return `${parts[0]} ${rft ? "running length" : "net area"}`;
  return `${parts.join(" + ")} = ${fmt(line.baseMeasure)}`;
}
