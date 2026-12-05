import { Document } from "@react-pdf/renderer";
import { pdfSafe } from "@/lib/report/pdf-text";
import type { ReportData, ReportImages, ReportRegionRef } from "@/lib/report/types";
import { ComparisonPage } from "./comparison-page";
import { CostPage } from "./cost-page";
import { CoverPage } from "./cover-page";
import { MaterialsPage } from "./materials-page";
import { MeasurementsPage } from "./measurements-page";
import { NotesPage } from "./notes-page";
import { QuantitiesPage } from "./quantities-page";
import { RegionMapPage } from "./region-map-page";

export interface ReportDocumentProps {
  data: ReportData;
  images: ReportImages;
  /** regions drawn on the map; defaults to every numbered region */
  legend?: readonly ReportRegionRef[];
}

/**
 * The A4 report: cover, before/after, region map, materials, measurements,
 * quantities, cost and notes. All text is mapped to the PDF's standard-font
 * character set first (see pdf-text.ts).
 */
export function ReportDocument({ data: raw, images, legend }: ReportDocumentProps) {
  const safe = pdfSafe(raw);
  // Names in other scripts lose their characters in the standard fonts.
  const data = { ...safe, projectName: safe.projectName.trim() || "Untitled project" };
  const info = { projectName: data.projectName, dateLabel: data.dateLabel };
  return (
    <Document
      title={`${data.projectName}: renovation estimate`}
      author="Facade"
      creator="Facade"
      producer="Facade"
      subject="Exterior renovation preview, measurements and cost estimate"
      language="en-IN"
    >
      <CoverPage data={data} hero={images.redesigned} />
      <ComparisonPage data={data} images={images} info={info} />
      <RegionMapPage map={images.regionMap} legend={pdfSafe(legend ?? data.regions)} info={info} />
      <MaterialsPage data={data} info={info} />
      <MeasurementsPage data={data} info={info} />
      <QuantitiesPage data={data} info={info} />
      <CostPage data={data} info={info} />
      <NotesPage data={data} info={info} />
    </Document>
  );
}
