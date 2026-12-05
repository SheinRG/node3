import { Font, StyleSheet } from "@react-pdf/renderer";
import type { ReportImage } from "@/lib/report/types";

/**
 * PDF design tokens. Fonts are the built-in PDF standard fonts (Times for
 * display, Helvetica for text): always available, no network, and every
 * digit has the same width, so numbers line up like tabular figures. They
 * lack "₹", so all text goes through pdfSafe() (Rs.) first.
 */
export const C = {
  ink: "#1A1A17",
  muted: "#6B6860",
  terracotta: "#C2410C",
  terracottaSoft: "#FBEEE6",
  sage: "#3F5A4A",
  sageSoft: "#E8EFE9",
  line: "#E7E3DA",
  paper: "#F7F5F0",
  white: "#FFFFFF",
} as const;

export const SERIF = "Times-Roman";
export const SANS = "Helvetica";

export const PAGE = { width: 595.28, height: 841.89, marginX: 44, top: 40, bottom: 56 } as const;
export const CONTENT_WIDTH = PAGE.width - PAGE.marginX * 2;

// Hyphenating words mid-way looks broken in tables and formulas.
Font.registerHyphenationCallback((word) => [word]);

export const s = StyleSheet.create({
  page: {
    backgroundColor: C.white,
    color: C.ink,
    fontFamily: SANS,
    fontSize: 9,
    paddingTop: PAGE.top + 28,
    paddingBottom: PAGE.bottom,
    paddingHorizontal: PAGE.marginX,
  },
  /** Content wrapper. lineHeight must not be set on <Page>: it hides absolute fixed footers (react-pdf 4.9). */
  // A unitless lineHeight resolves against the element's own fontSize (default 18), so set both.
  body: { fontSize: 9, lineHeight: 1.4 },
  eyebrow: {
    fontFamily: SANS,
    fontWeight: 700,
    fontSize: 7,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    color: C.terracotta,
  },
  h1: { fontFamily: SERIF, fontSize: 26, lineHeight: 1.1, letterSpacing: -0.3, marginTop: 6 },
  h2: { fontFamily: SERIF, fontSize: 15, lineHeight: 1.2, marginBottom: 6 },
  lead: { color: C.muted, fontSize: 9.5, lineHeight: 1.4, marginTop: 6, maxWidth: 400 },
  muted: { color: C.muted },
  small: { fontSize: 7.5, lineHeight: 1.35, color: C.muted },
  bold: { fontWeight: 700 },
  num: { textAlign: "right" },
  rule: { borderBottomWidth: 1, borderBottomColor: C.line },
  card: {
    backgroundColor: C.paper,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 8,
    padding: 12,
  },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
});

/** Largest width × height with the image's aspect ratio that fits the box. */
export function fitImage(image: ReportImage, maxWidth: number, maxHeight: number) {
  const aspect = image.width / Math.max(1, image.height);
  const width = Math.min(maxWidth, maxHeight * aspect);
  return { width, height: width / aspect };
}
