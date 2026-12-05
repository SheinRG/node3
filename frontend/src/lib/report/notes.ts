import {
  ACCURACY_BAND_PCT,
  CROSS_CHECK_WARN_PCT,
  REFERENCE_PRESETS,
  type Estimate,
  formatNumber,
  formatRate,
} from "@/lib/estimation";
import type { RegionType } from "@/data/region-types";
import type { Material } from "@/types/material";
import type { ProjectSettings } from "@/types/project";
import type { ReportCalibrationInput, ReportNote } from "./types";

export const REPORT_DISCLAIMER = "Advisory estimate, not legally binding. Verify measurements on site.";

export const REPORT_LIMITATIONS: readonly ReportNote[] = [
  { title: "Single viewpoint", detail: "Only the photographed side is measured. Other sides are included only through the facade multiplier, as copies of this one." },
  { title: "Planar facade assumption", detail: "The facade is treated as one flat plane. Balconies, pillars and other projections are measured on that plane, so their depth is not captured." },
  { title: "Reference scale error", detail: "Areas scale with the square of the reference length: a 5% error in the reference line gives about a 10% error in every area." },
  { title: "Occlusion", detail: "Trees, cars, wires and gates hide parts of the facade. Hidden surfaces are not measured." },
  { title: "Lighting affects the preview", detail: "The preview relights materials with the photo's own light. Colours look different in other light and at other times of day." },
  { title: "AI render may hallucinate", detail: "AI renders can invent or alter details such as openings and trims. Use them for mood, never for measurement." },
  { title: "Rates vary by city and supplier", detail: "Material prices depend on city, brand, grade and supplier. Replace the sample rates with local quotes before budgeting." },
  { title: "Labour rates vary", detail: "Labour depends on the contractor, access and scaffolding height. Scaffolding, surface repair and debris removal are not included." },
  { title: "No structural assessment", detail: "Plaster condition, dampness, cracks and the wall's capacity to carry heavy cladding are not checked." },
  { title: "Segmentation errors", detail: "Region masks can bleed or miss edges on low-contrast surfaces. Check the region map before relying on the areas." },
];

interface AssumptionContext {
  estimate: Estimate;
  materials: ReadonlyMap<string, Material>;
  settings: ProjectSettings;
  calibration: ReportCalibrationInput;
  regionTypes: ReadonlySet<RegionType>;
}

const ft = (n: number) => `${formatNumber(n, 2)} ft`;

function usedMaterials(ctx: AssumptionContext): Material[] {
  const ids = [...new Set(ctx.estimate.lines.map((l) => l.materialId))];
  return ids.flatMap((id) => ctx.materials.get(id) ?? []);
}

function rateAssumptions(ctx: AssumptionContext): string[] {
  const edited = ctx.estimate.lines.filter((l) => l.rateEdited.material || l.rateEdited.labor);
  const names = [...new Set(edited.map((l) => l.materialName))];
  return [
    "All rates are sample rates in INR from the Facade catalogue, not supplier quotes. Edit them to match your local quotes.",
    ...(names.length > 0 ? [`Rates edited for this project: ${names.join(", ")}.`] : []),
    "Labour is charged on the net area (or running length) without wastage.",
  ];
}

function materialAssumptions(ctx: AssumptionContext): string[] {
  const used = usedMaterials(ctx);
  const out: string[] = [];
  const wastage = used.map((m) => `${m.name} ${formatNumber(m.wastagePct, 1)}%`);
  if (wastage.length > 0) out.push(`Wastage allowances: ${wastage.join(", ")}.`);
  for (const m of used) {
    const p = m.params;
    if (p.kind === "paint") {
      out.push(
        `${m.name}: ${ctx.settings.paintCoats} coats at ${formatNumber(p.coverageSqftPerLitrePerCoat)} sqft per litre per coat, one primer coat at ${formatNumber(p.primerCoverageSqftPerLitre)} sqft/L (${formatRate(p.primerRatePerLitre, "L")}), bought in ${p.packSizesLitre.join(", ")} L packs.`,
      );
    } else if (p.kind === "tile") {
      out.push(`${m.name}: ${ft(p.tileWidthFt)} × ${ft(p.tileHeightFt)} pieces, ${p.piecesPerBox} per box; whole boxes are priced.`);
    } else if (p.kind === "sheet") {
      out.push(`${m.name}: ${ft(p.sheetWidthFt)} × ${ft(p.sheetHeightFt)} sheets; whole sheets are priced.`);
    }
  }
  return out;
}

function regionAssumptions(ctx: AssumptionContext): string[] {
  const { regionTypes: types, settings } = ctx;
  const out = ["Windows, doors and gates are subtracted from a surface only where they overlap it."];
  if (types.has("pillar")) {
    out.push(`Pillars: the visible face is multiplied by the number of sides that get the material (default ${settings.defaultPillarSides}).`);
  }
  if (types.has("railing")) {
    out.push(`Railings: running length from the rectified horizontal extent; area uses a railing height of ${ft(settings.defaultRailingHeightFt)} unless set per railing.`);
  }
  if (types.has("balcony")) {
    out.push("Balconies: only the visible front face is measured; soffits and inner faces are excluded.");
  }
  const n = settings.facadeMultiplier;
  out.push(
    n > 1
      ? `Facade multiplier ${n}: the same design is applied to ${n} similar sides, so every measure is multiplied by ${n}.`
      : "Facade multiplier 1: only the photographed facade is estimated.",
  );
  return out;
}

function calibrationAssumptions(ctx: AssumptionContext): string[] {
  const { perspectiveApplied, reference, crossCheck, accuracyPct } = ctx.calibration;
  const out = [
    perspectiveApplied
      ? "Perspective corrected with a 4-corner facade homography; areas are integrated on the straightened facade plane."
      : "Perspective correction was skipped: areas assume the photo was taken straight on.",
  ];
  if (!reference) out.push("No reference measurement was set, so areas could not be scaled to feet.");
  else if (reference.preset === "custom") out.push(`Scale from a custom reference line of ${ft(reference.lengthFt)}.`);
  else {
    const preset = REFERENCE_PRESETS.find((p) => p.id === reference.preset);
    out.push(`Scale from a reference line: ${preset?.label ?? "preset"} (${ft(reference.lengthFt)}).`);
  }
  if (crossCheck) {
    const verdict = crossCheck.warn
      ? `above the ${CROSS_CHECK_WARN_PCT}% tolerance, so the accuracy band was widened`
      : `within the ${CROSS_CHECK_WARN_PCT}% tolerance`;
    out.push(
      `Cross-check: known facade width ${ft(crossCheck.knownWidthFt)} vs ${ft(crossCheck.measuredWidthFt)} measured (${formatNumber(crossCheck.disagreementPct, 1)}% difference, ${verdict}).`,
    );
  }
  out.push(
    `Accuracy band ±${formatNumber(accuracyPct, 0)}% on every area and the total (±${ACCURACY_BAND_PCT.calibrated}% with perspective and reference set, ±${ACCURACY_BAND_PCT.uncorrected}% without perspective, +${ACCURACY_BAND_PCT.crossCheckPenalty}% when the cross-check disagrees).`,
  );
  return out;
}

function taxAssumptions(estimate: Estimate): string[] {
  const contingency = `Contingency of ${formatNumber(estimate.contingencyPct, 1)}% on the subtotal.`;
  const gst = estimate.gstEnabled
    ? `GST at ${formatNumber(estimate.gstPct, 1)}% on subtotal plus contingency.`
    : "GST not included.";
  return [contingency, gst];
}

export function buildAssumptions(ctx: AssumptionContext): string[] {
  return [
    ...rateAssumptions(ctx),
    ...materialAssumptions(ctx),
    ...regionAssumptions(ctx),
    ...calibrationAssumptions(ctx),
    ...taxAssumptions(ctx.estimate),
  ];
}
