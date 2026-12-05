import { describe, expect, it } from "vitest";
import { MATERIALS } from "@/data/materials";
import { DEFAULT_SETTINGS, type Assignment, type ProjectSettings } from "@/types/project";
import type { RegionMeasurement } from "./area";
import { type BuildEstimateInput, buildEstimate } from "./cost";

function measurement(regionId: string, type: RegionMeasurement["type"], netAreaSqft: number, lengthRft: number | null = null): RegionMeasurement {
  return {
    regionId,
    type,
    grossAreaSqft: netAreaSqft,
    openingsSqft: 0,
    netAreaSqft,
    lengthRft,
    sidesMultiplier: 1,
    method: "test",
    accuracyPct: 10,
  };
}

const assign = (materialId: string, variantId: string | null = null): Assignment => ({ materialId, variantId, strength: 0.85 });

const regions: BuildEstimateInput["regions"] = [
  { id: "wall1", type: "wall" },
  { id: "wall2", type: "wall" },
  { id: "pillar1", type: "pillar" },
  { id: "rail1", type: "railing" },
  { id: "win1", type: "window" },
];

const measurements = [
  measurement("wall1", "wall", 130),
  measurement("wall2", "wall", 130),
  measurement("pillar1", "pillar", 48),
  measurement("rail1", "railing", 70, 20),
  measurement("win1", "window", 15),
];

const baseDesign = {
  assignments: {
    wall1: assign("paint-emulsion", "terracotta"),
    wall2: assign("paint-emulsion", "terracotta"),
    pillar1: assign("stone-sandstone", "dholpur-beige"),
    rail1: assign("railing-ss", "brushed-steel"),
  },
};

function estimate(overrides: Partial<BuildEstimateInput> = {}, settings: Partial<ProjectSettings> = {}) {
  return buildEstimate({
    regions,
    measurements,
    design: baseDesign,
    materials: MATERIALS,
    rateOverrides: {},
    settings: { ...DEFAULT_SETTINGS, ...settings },
    accuracyPct: 10,
    ...overrides,
  });
}

describe("buildEstimate", () => {
  it("aggregates regions per material + variant and rounds quantities once", () => {
    const e = estimate();
    const paint = e.lines.find((l) => l.materialId === "paint-emulsion");
    expect(paint?.regionIds).toEqual(["wall1", "wall2"]);
    expect(paint?.baseMeasure).toBe(260);
    expect(paint?.variantName).toBe("Terracotta");
    // 260 sqft -> 4.55 L -> 5 L (two separate 130 sqft walls would need 3 L + 3 L)
    expect(paint?.quantity.purchase.count).toBe(5);
    expect(paint?.quantity.primer?.litresPurchased).toBe(2);
    expect(paint?.materialCost).toBe(5 * 380 + 2 * 220);
    expect(paint?.laborCost).toBe(260 * 14);
  });

  it("computes category subtotals, contingency, GST and the accuracy band", () => {
    const e = estimate();
    expect(e.categories).toEqual([
      { category: "paint", materialCost: 2340, laborCost: 3640, total: 5980 },
      { category: "stone", materialCost: 8976, laborCost: 3120, total: 12096 },
      { category: "railing", materialCost: 33600, laborCost: 5000, total: 38600 },
    ]);
    expect(e.lines.map((l) => l.category)).toEqual(["paint", "stone", "railing"]);
    expect(e.materialTotal).toBe(44916);
    expect(e.laborTotal).toBe(11760);
    expect(e.subtotal).toBe(56676);
    expect(e.contingency).toBe(2834); // 5% of 56,676 = 2,833.8
    expect(e.gst).toBe(10712); // 18% of 59,510 = 10,711.8
    expect(e.grandTotal).toBe(70222);
    expect([e.low, e.high]).toEqual([63200, 77244]);
    expect(e.ignored).toEqual([]);
  });

  it("drops GST when it is toggled off", () => {
    const e = estimate({}, { gstEnabled: false });
    expect(e.gstEnabled).toBe(false);
    expect(e.gst).toBe(0);
    expect(e.grandTotal).toBe(56676 + 2834);
  });

  it("honours contingency percentage changes", () => {
    expect(estimate({}, { contingencyPct: 0, gstEnabled: false }).grandTotal).toBe(56676);
    expect(estimate({}, { contingencyPct: 10, gstEnabled: false }).contingency).toBe(5668);
  });

  it("applies rate overrides per material and flags them", () => {
    const e = estimate({ rateOverrides: { "paint-emulsion": { materialRate: 400, laborRate: 10 }, "railing-ss": { laborRate: 300 } } });
    const paint = e.lines.find((l) => l.materialId === "paint-emulsion");
    expect(paint?.materialCost).toBe(5 * 400 + 2 * 220);
    expect(paint?.laborCost).toBe(2600);
    expect(paint?.rateEdited).toEqual({ material: true, labor: true });
    const rail = e.lines.find((l) => l.materialId === "railing-ss");
    expect(rail?.materialCost).toBe(33600);
    expect(rail?.laborCost).toBe(6000);
    expect(rail?.rateEdited).toEqual({ material: false, labor: true });
    expect(e.lines.find((l) => l.materialId === "stone-sandstone")?.rateEdited).toEqual({ material: false, labor: false });
  });

  it("multiplies every line by the facade multiplier and shows it in the math", () => {
    const e = estimate({}, { facadeMultiplier: 2 });
    expect(e.facadeMultiplier).toBe(2);
    const paint = e.lines.find((l) => l.materialId === "paint-emulsion");
    expect(paint?.quantity.measure).toBe(520);
    expect(paint?.quantity.formulas.measure).toBe("260 sqft × 2 similar sides = 520 sqft");
    expect(paint?.quantity.purchase.packs).toEqual([{ sizeLitres: 10, count: 1 }]);
    expect(e.lines.find((l) => l.materialId === "railing-ss")?.quantity.measure).toBe(40);
    expect(e.lines.find((l) => l.materialId === "stone-sandstone")?.materialCost).toBe(Math.round(105.6 * 170));
  });

  it("keeps different colours of the same material as separate purchase lines", () => {
    const design = { assignments: { ...baseDesign.assignments, wall2: assign("paint-emulsion", "sage") } };
    const paints = estimate({ design }).lines.filter((l) => l.materialId === "paint-emulsion");
    expect(paints.map((l) => [l.variantName, l.baseMeasure])).toEqual([
      ["Sage", 130],
      ["Terracotta", 130],
    ]);
  });

  it("ignores disallowed, unknown, missing, suggested and unmeasured assignments", () => {
    const design = {
      assignments: {
        wall1: assign("railing-glass"),
        wall2: assign("unobtainium"),
        win1: assign("paint-emulsion", "ochre"),
        ghost: assign("paint-emulsion"),
        sugg: assign("paint-emulsion"),
        unmeasured: assign("paint-emulsion"),
        pillar1: assign("stone-sandstone"),
      },
    };
    const e = estimate({
      design,
      regions: [...regions, { id: "sugg", type: "wall", suggested: true }, { id: "unmeasured", type: "wall" }],
    });
    expect(e.lines.map((l) => l.materialId)).toEqual(["stone-sandstone"]);
    expect(e.ignored.map((i) => [i.regionId, i.reason])).toEqual([
      ["wall1", "not-allowed"],
      ["wall2", "unknown-material"],
      ["win1", "not-allowed"],
      ["ghost", "missing-region"],
      ["sugg", "suggested-region"],
      ["unmeasured", "not-measured"],
    ]);
  });

  it("returns an all-zero estimate when there is no design", () => {
    const e = estimate({ design: null });
    expect(e.lines).toEqual([]);
    expect(e.categories).toEqual([]);
    expect([e.subtotal, e.contingency, e.gst, e.grandTotal, e.low, e.high]).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it("sanitises malformed settings, rates and accuracy instead of throwing", () => {
    const e = buildEstimate({
      regions,
      measurements,
      design: baseDesign,
      materials: MATERIALS,
      rateOverrides: { "paint-emulsion": { materialRate: Number.NaN } },
      settings: { contingencyPct: Number.NaN, gstPct: 99, facadeMultiplier: 0, gstEnabled: true },
      accuracyPct: Number.NaN,
    });
    expect(e.contingencyPct).toBe(5);
    expect(e.gstPct).toBe(40);
    expect(e.facadeMultiplier).toBe(1);
    expect(e.accuracyPct).toBe(0);
    expect(e.lines.find((l) => l.materialId === "paint-emulsion")?.rateEdited.material).toBe(false);
    expect(Number.isFinite(e.grandTotal)).toBe(true);
  });
});
