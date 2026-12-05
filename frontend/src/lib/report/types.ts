import type { RegionType } from "@/data/region-types";
import type { CrossCheckResult, Estimate, RegionMeasurement } from "@/lib/estimation";
import type { Durability, Material } from "@/types/material";
import type { Assignment, ProjectSettings, ReferencePreset } from "@/types/project";

/** Plain inputs of buildReportData(); no store, DOM or React types. */

export interface ReportRegionInput {
  id: string;
  type: RegionType;
  label: string;
  suggested?: boolean;
}

export interface ReportCalibrationInput {
  perspectiveApplied: boolean;
  /** null when no reference line is set */
  reference: { preset: ReferencePreset; lengthFt: number } | null;
  accuracyPct: number;
  crossCheck: CrossCheckResult | null;
}

export interface ReportInput {
  projectName: string;
  date: Date;
  regions: readonly ReportRegionInput[];
  measurements: readonly RegionMeasurement[];
  estimate: Estimate;
  design: { name: string; assignments: Record<string, Assignment> } | null;
  materials: readonly Material[];
  settings: Partial<ProjectSettings> | null;
  calibration: ReportCalibrationInput;
  hasAiRender: boolean;
}

/** A region as numbered on the region map and in every table. */
export interface ReportRegionRef {
  id: string;
  number: number;
  label: string;
  type: RegionType;
  typeLabel: string;
  color: string;
}

export interface ReportMaterialRow {
  regionNumber: number;
  regionLabel: string;
  regionColor: string;
  materialName: string;
  variantName: string | null;
  swatch: string;
  categoryLabel: string;
  durability: Durability;
  lifespan: string;
  maintenance: string;
}

export interface ReportMaterialNote {
  materialName: string;
  categoryLabel: string;
  description: string;
  suitability: string;
  variants: { name: string; color: string }[];
  regionLabels: string[];
}

export interface ReportMeasurementRow {
  regionNumber: number;
  regionLabel: string;
  typeLabel: string;
  color: string;
  gross: string;
  openings: string;
  net: string;
  method: string;
  band: string;
}

export interface ReportQuantityRow {
  materialName: string;
  categoryLabel: string;
  regions: string;
  measure: string;
  formulas: { label: string; text: string }[];
  purchase: string;
  materialCost: string;
  laborCost: string;
  total: string;
}

export interface ReportCostRow {
  label: string;
  material: string;
  labor: string;
  subtotal: string;
}

export interface ReportChartBar {
  label: string;
  material: number;
  labor: number;
  /** formatted material + labour */
  total: string;
}

export interface ReportCosts {
  rows: ReportCostRow[];
  subtotal: ReportCostRow;
  /** contingency and GST lines, in order */
  adjustments: { label: string; value: string }[];
  grandTotal: string;
  band: string;
  range: string;
  chart: ReportChartBar[];
}

export interface ReportNote {
  title: string;
  detail: string;
}

export interface ReportSummary {
  grandTotal: string;
  band: string;
  range: string;
  coveredArea: string | null;
  railingLength: string | null;
  regionCount: number;
  lineCount: number;
  perspectiveApplied: boolean;
}

export interface ReportData {
  projectName: string;
  designName: string | null;
  dateLabel: string;
  /** local yyyy-mm-dd */
  dateISO: string;
  summary: ReportSummary;
  regions: ReportRegionRef[];
  materials: ReportMaterialRow[];
  materialNotes: ReportMaterialNote[];
  /** non-opening regions left as they are */
  unchangedRegions: string[];
  measurements: ReportMeasurementRow[];
  quantities: ReportQuantityRow[];
  costs: ReportCosts;
  assumptions: string[];
  limitations: ReportNote[];
  disclaimer: string;
  hasAiRender: boolean;
  /** page titles in document order */
  pages: string[];
}

/** JPEG data URL plus its pixel size (for aspect ratios in the PDF). */
export interface ReportImage {
  dataUrl: string;
  width: number;
  height: number;
}

export interface ReportImages {
  original: ReportImage;
  redesigned: ReportImage;
  regionMap: ReportImage;
  aiRender: ReportImage | null;
}
