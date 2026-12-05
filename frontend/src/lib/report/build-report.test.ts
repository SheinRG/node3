import { describe, expect, it } from "vitest";
import { MATERIALS } from "@/data/materials";
import { buildEstimate, measureRegions } from "@/lib/estimation";
import { rectMask } from "@/lib/estimation/test-helpers";
import { DEFAULT_SETTINGS, type ProjectSettings } from "@/types/project";
import { IDENTITY_MAT3 } from "@/types/geometry";
import { buildReportData, localDateISO, reportFileName } from "./build-report";
import type { ReportInput, ReportRegionInput } from "./types";

const W = 200;
const H = 100;
const FT_PER_PX = 0.1;

const regionDefs = [
  { id: "rail", type: "railing", label: "Railing 1", mask: rectMask(W, H, 60, 60, 120, 80) },
  { id: "wall", type: "wall", label: "Wall 1", mask: rectMask(W, H, 0, 0, 140, 100) },
  { id: "win", type: "window", label: "Window 1", mask: rectMask(W, H, 20, 20, 40, 50) },
  { id: "pillar", type: "pillar", label: "Pillar 1", mask: rectMask(W, H, 150, 0, 160, 100) },
  { id: "parapet", type: "parapet", label: "Parapet 1", mask: rectMask(W, H, 160, 0, 200, 10) },
  { id: "ghost", type: "wall", label: "Wall 2", mask: rectMask(W, H, 0, 0, 5, 5), suggested: true },
] as const;

function makeInput(settings: Partial<ProjectSettings> = {}): ReportInput {
  const fullSettings = { ...DEFAULT_SETTINGS, ...settings };
  const regions: ReportRegionInput[] = regionDefs.map(({ id, type, label, ...rest }) => ({
    id,
    type,
    label,
    suggested: "suggested" in rest ? rest.suggested : false,
  }));
  const measurements = measureRegions({
    regions: regionDefs.map((r) => ({ ...r })),
    H: IDENTITY_MAT3,
    ftPerPx: FT_PER_PX,
    accuracyPct: 20,
    perspectiveApplied: false,
    settings: fullSettings,
  });
  const design = {
    name: "Warm Stone",
    assignments: {
      wall: { materialId: "paint-emulsion", variantId: "sand-beige", strength: 0.85 },
      pillar: { materialId: "stone-slate", variantId: "slate-grey", strength: 0.85 },
      rail: { materialId: "railing-ms", variantId: null, strength: 1 },
    },
  };
  const estimate = buildEstimate({ regions, measurements, design, materials: MATERIALS, settings: fullSettings, accuracyPct: 20 });
  return {
    projectName: "  Sharma Residence ",
    date: new Date(2026, 11, 5, 23, 30),
    regions,
    measurements,
    estimate,
    design,
    materials: MATERIALS,
    settings: fullSettings,
    calibration: { perspectiveApplied: false, reference: { preset: "door_7ft", lengthFt: 7 }, accuracyPct: 20, crossCheck: null },
    hasAiRender: false,
  };
}

describe("buildReportData", () => {
  const data = buildReportData(makeInput());

  it("numbers accepted regions grouped by type and skips suggested ones", () => {
    expect(data.regions.map((r) => `${r.number}:${r.label}`)).toEqual([
      "1:Wall 1",
      "2:Window 1",
      "3:Pillar 1",
      "4:Parapet 1",
      "5:Railing 1",
    ]);
    expect(data.projectName).toBe("Sharma Residence");
    expect(data.dateISO).toBe("2026-12-05");
    expect(data.pages).toHaveLength(8);
  });

  it("lists materials per region with durability and maintenance, and unchanged regions", () => {
    const wall = data.materials.find((m) => m.regionLabel === "Wall 1");
    expect(wall).toMatchObject({ materialName: "Exterior emulsion paint", variantName: "Sand Beige", durability: "Medium", lifespan: "5-7 years" });
    expect(wall?.maintenance).toMatch(/repaint/i);
    expect(data.materials.find((m) => m.regionLabel === "Railing 1")?.variantName).toBeTruthy();
    expect(data.unchangedRegions).toEqual(["Parapet 1"]);
    expect(data.materialNotes.map((n) => n.materialName)).toHaveLength(3);
  });

  it("reports gross, openings and net areas with the method and band", () => {
    const wall = data.measurements.find((m) => m.regionLabel === "Wall 1");
    // 140 × 100 px × 0.01 sqft/px² = 140 sqft; the 20 × 30 px window = 6 sqft
    expect(wall).toMatchObject({ gross: "140 sqft", openings: "6 sqft", net: "134 sqft", band: "±20%" });
    expect(wall?.method).toMatch(/no perspective/i);
    const pillar = data.measurements.find((m) => m.regionLabel === "Pillar 1");
    expect(pillar?.gross).toBe("40 sqft"); // 10 sqft face × 4 sides
    const rail = data.measurements.find((m) => m.regionLabel === "Railing 1");
    expect(rail?.net).toBe("6 rft (21 sqft)"); // 60 px × 0.1 ft, × 3.5 ft height
    expect(data.measurements.find((m) => m.regionLabel === "Window 1")?.openings).toBe("–");
  });

  it("includes the show-the-math formulas for every quantity line", () => {
    const paint = data.quantities.find((q) => q.materialName.startsWith("Exterior emulsion paint"));
    expect(paint?.materialName).toBe("Exterior emulsion paint, Sand Beige");
    expect(paint?.measure).toBe("134 sqft");
    expect(paint?.formulas.map((f) => f.label)).toEqual(["Quantity", "Primer", "Material", "Labour"]);
    expect(paint?.formulas[0].text).toContain("134 sqft × 2 coats ÷ 120 sqft/L");
    expect(data.quantities.find((q) => q.materialName.startsWith("MS"))?.measure).toBe("6 rft");
  });

  it("builds cost rows, contingency, GST and the banded total from the estimate", () => {
    const { estimate } = makeInput();
    expect(data.costs.rows.map((r) => r.label)).toEqual(["Paint", "Stone cladding", "Railings"]);
    expect(data.costs.adjustments[0].label).toBe("Contingency (5%)");
    expect(data.costs.adjustments[1].label).toBe("GST (18%)");
    expect(data.costs.grandTotal).toBe(`₹${estimate.grandTotal.toLocaleString("en-IN")}`);
    expect(data.summary.band).toBe("±20%");
    expect(data.costs.chart.reduce((s, b) => s + b.material + b.labor, 0)).toBe(estimate.subtotal);
  });

  it("states GST as not included when it is switched off", () => {
    const noGst = buildReportData(makeInput({ gstEnabled: false }));
    expect(noGst.costs.adjustments[1]).toEqual({ label: "GST", value: "Not included" });
    expect(noGst.assumptions).toContain("GST not included.");
  });

  it("lists the assumptions that apply and all limitations", () => {
    const text = data.assumptions.join("\n");
    expect(text).toMatch(/sample rates/i);
    expect(text).toMatch(/2 coats/);
    expect(text).toMatch(/Wastage allowances: .*Exterior emulsion paint 5%/);
    expect(text).toMatch(/default 4/);
    expect(text).toMatch(/railing height of 3.5 ft/);
    expect(text).toMatch(/Facade multiplier 1/);
    expect(text).toMatch(/Perspective correction was skipped/);
    expect(text).toMatch(/Standard door height \(7 ft\)/);
    expect(data.limitations.map((l) => l.title)).toContain("No structural assessment");
    expect(data.limitations).toHaveLength(10);
    expect(data.disclaimer).toBe("Advisory estimate, not legally binding. Verify measurements on site.");
  });

  it("explains the facade multiplier when it is above 1", () => {
    const data2 = buildReportData(makeInput({ facadeMultiplier: 2 }));
    expect(data2.assumptions.join(" ")).toMatch(/applied to 2 similar sides/);
    expect(data2.quantities[0].formulas[0].label).toBe("Measure");
  });

  it("handles an empty project without throwing", () => {
    const empty = buildReportData({
      ...makeInput(),
      projectName: "",
      regions: [],
      measurements: [],
      design: null,
      estimate: buildEstimate({ regions: [], measurements: [], design: null, materials: MATERIALS, settings: null, accuracyPct: 20 }),
    });
    expect(empty.projectName).toBe("Untitled project");
    expect(empty.quantities).toEqual([]);
    expect(empty.summary.coveredArea).toBeNull();
    expect(empty.costs.grandTotal).toBe("₹0");
  });
});

describe("report file name", () => {
  it("slugs the project name and uses the local date", () => {
    expect(reportFileName("Sharma Résidence / Phase 2!", new Date(2026, 0, 9))).toBe(
      "facade-sharma-residence-phase-2-2026-01-09.pdf",
    );
    expect(reportFileName("   ", new Date(2026, 0, 9))).toBe("facade-project-2026-01-09.pdf");
    expect(localDateISO(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
});
