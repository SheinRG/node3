import { formatINR, formatRft, formatSqft, sanitizeSettings } from "@/lib/estimation";
import { REPORT_DISCLAIMER, REPORT_LIMITATIONS, buildAssumptions } from "./notes";
import { numberReportRegions } from "./regions";
import { bandText, costTables, materialTables, measurementRows, quantityRows } from "./tables";
import type { ReportData, ReportInput, ReportSummary } from "./types";

export type * from "./types";

export const REPORT_PAGES = [
  "Cover",
  "Original vs redesigned",
  "Region map",
  "Selected materials",
  "Measurements",
  "Quantities",
  "Cost breakdown",
  "Assumptions & limitations",
] as const;

const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar date as yyyy-mm-dd (not UTC, so late-evening exports keep today's date). */
export function localDateISO(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatReportDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function summarize(input: ReportInput, regionCount: number): ReportSummary {
  const { estimate } = input;
  let area = 0;
  let length = 0;
  for (const line of estimate.lines) {
    if (line.quantity.measureUnit === "rft") length += line.quantity.measure;
    else area += line.quantity.measure;
  }
  return {
    grandTotal: formatINR(estimate.grandTotal),
    band: bandText(estimate.accuracyPct),
    range: `${formatINR(estimate.low)} – ${formatINR(estimate.high)}`,
    coveredArea: area > 0 ? formatSqft(area) : null,
    railingLength: length > 0 ? formatRft(length) : null,
    regionCount,
    lineCount: estimate.lines.length,
    perspectiveApplied: input.calibration.perspectiveApplied,
  };
}

/**
 * Turns plain project data (regions, measurements, the priced estimate,
 * the active design and calibration) into every string and number the PDF
 * report shows. Pure: no DOM, React or store access.
 */
export function buildReportData(input: ReportInput): ReportData {
  const refs = numberReportRegions(input.regions);
  const materials = new Map(input.materials.map((m) => [m.id, m]));
  const settings = sanitizeSettings(input.settings);
  const tables = materialTables(refs, input.design?.assignments ?? {}, materials);

  return {
    projectName: input.projectName.trim() || "Untitled project",
    designName: input.design?.name.trim() || null,
    dateLabel: formatReportDate(input.date),
    dateISO: localDateISO(input.date),
    summary: summarize(input, refs.length),
    regions: refs,
    materials: tables.rows,
    materialNotes: tables.notes,
    unchangedRegions: tables.unchanged,
    measurements: measurementRows(refs, input.measurements),
    quantities: quantityRows(input.estimate, refs),
    costs: costTables(input.estimate),
    assumptions: buildAssumptions({
      estimate: input.estimate,
      materials,
      settings,
      calibration: input.calibration,
      regionTypes: new Set(refs.map((r) => r.type)),
    }),
    limitations: [...REPORT_LIMITATIONS],
    disclaimer: REPORT_DISCLAIMER,
    hasAiRender: input.hasAiRender,
    pages: [...REPORT_PAGES],
  };
}

/** "facade-sharma-residence-2026-12-05.pdf" */
export function reportFileName(projectName: string, date: Date): string {
  const slug = projectName
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
  return `facade-${slug || "project"}-${localDateISO(date)}.pdf`;
}
