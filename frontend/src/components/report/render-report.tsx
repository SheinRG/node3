import { pdf } from "@react-pdf/renderer";
import { ReportDocument, type ReportDocumentProps } from "./report-document";

/**
 * Renders the report to a PDF Blob in the browser. Import this module
 * dynamically (`await import(...)`) so @react-pdf/renderer stays out of the
 * editor bundle until the user exports.
 */
export function renderReportPdf(props: ReportDocumentProps): Promise<Blob> {
  return pdf(<ReportDocument {...props} />).toBlob();
}
