import { describe, expect, it } from "vitest";
import { IDENTITY_MAT3 } from "@/types/geometry";
import type { Region } from "@/types/project";
import { categoryChartData, describeShares, topCategories } from "./chart-data";
import { accuracyInfo, costSplit, measureBreakdown, sharePct, totalsMath } from "./estimate-math";
import { buildMeasurePayload, samePayload } from "./measure-payload";
import { nextRateOverride, parseNumberInput } from "./rate-input";

describe("parseNumberInput", () => {
  it("accepts grouped and currency-prefixed numbers", () => {
    expect(parseNumberInput("1,200")).toEqual({ ok: true, value: 1200 });
    expect(parseNumberInput(" ₹ 450.555 ")).toEqual({ ok: true, value: 450.56 });
    expect(parseNumberInput(".5")).toEqual({ ok: true, value: 0.5 });
    expect(parseNumberInput("0")).toEqual({ ok: true, value: 0 });
  });

  it("rejects empty, text, negative and out-of-range input", () => {
    expect(parseNumberInput("", { noun: "Rate" })).toEqual({ ok: false, error: "Enter a rate" });
    expect(parseNumberInput("12abc").ok).toBe(false);
    expect(parseNumberInput("-5", { noun: "Rate" })).toEqual({ ok: false, error: "Rate can't be negative" });
    expect(parseNumberInput("100001")).toEqual({ ok: false, error: "Maximum is 1,00,000" });
    expect(parseNumberInput("0.2", { min: 0.5, max: 20 })).toEqual({ ok: false, error: "Minimum is 0.5" });
  });

  it("rounds to the requested decimals", () => {
    expect(parseNumberInput("3.46", { decimals: 1 })).toEqual({ ok: true, value: 3.5 });
  });
});

describe("nextRateOverride", () => {
  const defaults = { materialRate: 380, laborRate: 14 };

  it("stores only rates that differ from the catalog", () => {
    expect(nextRateOverride(defaults, undefined, { field: "materialRate", value: 400 })).toEqual({
      materialRate: 400,
      laborRate: undefined,
    });
    expect(
      nextRateOverride(defaults, { materialRate: 400 }, { field: "laborRate", value: 16 }),
    ).toEqual({ materialRate: 400, laborRate: 16 });
  });

  it("returns null once every rate is back to its default", () => {
    expect(nextRateOverride(defaults, { materialRate: 400 }, { field: "materialRate", value: 380 })).toBeNull();
  });
});

describe("totalsMath", () => {
  const estimate = {
    materialTotal: 60000,
    laborTotal: 40000,
    subtotal: 100000,
    contingencyPct: 5,
    contingency: 5000,
    gstEnabled: true,
    gstPct: 18,
    gst: 18900,
    grandTotal: 123900,
    accuracyPct: 10,
    low: 111510,
    high: 136290,
  };

  it("spells out every total with Indian grouping", () => {
    const math = totalsMath(estimate);
    expect(math.subtotal).toBe("₹60,000 materials + ₹40,000 labour = ₹1,00,000");
    expect(math.contingency).toBe("₹1,00,000 × 5% = ₹5,000");
    expect(math.gst).toBe("(₹1,00,000 + ₹5,000) × 18% = ₹18,900");
    expect(math.grandTotal).toBe("₹1,00,000 + ₹5,000 + ₹18,900 GST = ₹1,23,900");
    expect(math.band).toBe("₹1,23,900 ± 10% = ₹1,11,510 to ₹1,36,290");
  });

  it("drops the GST line when GST is off", () => {
    const math = totalsMath({ ...estimate, gstEnabled: false, gst: 0, grandTotal: 105000 });
    expect(math.gst).toBeNull();
    expect(math.grandTotal).toBe("₹1,05,000 (GST off) = ₹1,05,000");
  });
});

describe("shares", () => {
  it("splits material and labour into percentages that add to 100", () => {
    expect(costSplit(1, 2)).toEqual({ materialPct: 33, laborPct: 67 });
    expect(costSplit(0, 0)).toEqual({ materialPct: 0, laborPct: 0 });
    expect(sharePct(5, 0)).toBe(0);
  });

  it("shapes category chart data in catalog order and skips zero rows", () => {
    const data = categoryChartData([
      { category: "paint", materialCost: 3000, laborCost: 1000, total: 4000 },
      { category: "stone", materialCost: 0, laborCost: 0, total: 0 },
      { category: "railing", materialCost: 5000, laborCost: 1000, total: 6000 },
    ]);
    expect(data.map((d) => [d.category, d.pct, d.material, d.labour])).toEqual([
      ["paint", 40, 3000, 1000],
      ["railing", 60, 5000, 1000],
    ]);
    expect(data[0].color).toBe("#c2410c");
    expect(topCategories(data, 1).map((d) => d.category)).toEqual(["railing"]);
    expect(describeShares(data, (n) => `₹${n}`)).toBe("Paint ₹4000 (40%), Railings ₹6000 (60%)");
    expect(describeShares([], String)).toBe("No costs yet");
  });
});

describe("accuracyInfo", () => {
  it("is good only with perspective and no cross-check conflict", () => {
    expect(accuracyInfo({ accuracyPct: 10, perspectiveApplied: true, crossCheckWarn: false }).tone).toBe("good");
    expect(accuracyInfo({ accuracyPct: 20, perspectiveApplied: false, crossCheckWarn: false })).toMatchObject({
      tone: "warn",
      label: "±20% · no perspective",
    });
    expect(accuracyInfo({ accuracyPct: 15, perspectiveApplied: true, crossCheckWarn: true }).tone).toBe("warn");
  });
});

describe("measure payload", () => {
  const mask = { width: 4, height: 4, counts: [0, 16] };
  const region = (id: string, extra: Partial<Region> = {}): Region => ({
    id,
    type: "wall",
    label: id,
    source: "polygon",
    polygon: null,
    mask,
    visible: true,
    suggested: false,
    ...extra,
  });
  const calibration = { H: IDENTITY_MAT3, ftPerPx: 0.1, accuracyPct: 20, perspectiveApplied: false };
  const settings = { defaultPillarSides: 4, defaultRailingHeightFt: 3.5 };
  const image = { width: 4, height: 4 };

  it("is null without image or scale and skips suggested regions", () => {
    expect(buildMeasurePayload({ regions: [], image: null, calibration, settings })).toBeNull();
    expect(
      buildMeasurePayload({ regions: [], image, calibration: { ...calibration, ftPerPx: null }, settings }),
    ).toBeNull();
    const payload = buildMeasurePayload({
      regions: [region("a"), region("b", { suggested: true })],
      image,
      calibration,
      settings,
    });
    expect(payload?.regions.map((r) => r.id)).toEqual(["a"]);
  });

  it("ignores label and visibility edits but not mask or scale changes", () => {
    const build = (regions: Region[], ftPerPx = 0.1) =>
      buildMeasurePayload({ regions, image, calibration: { ...calibration, ftPerPx }, settings });
    const base = build([region("a")]);
    expect(samePayload(base, build([region("a", { label: "Front", visible: false })]))).toBe(true);
    expect(samePayload(base, build([region("a", { mask: { ...mask } })]))).toBe(false);
    expect(samePayload(base, build([region("a")], 0.2))).toBe(false);
    expect(samePayload(base, null)).toBe(false);
  });
});

describe("measureBreakdown", () => {
  const m = (regionId: string, net: number, lengthRft: number | null = null) => ({
    regionId,
    type: "wall" as const,
    grossAreaSqft: net,
    openingsSqft: 0,
    netAreaSqft: net,
    lengthRft,
    sidesMultiplier: 1,
    method: "",
    accuracyPct: 10,
  });
  const byId = new Map([["a", m("a", 206.2)], ["b", m("b", 100)], ["r", m("r", 70, 20)]]);
  const label = (id: string) => `R-${id}`;

  it("sums several regions and names a single one", () => {
    const line = { regionIds: ["a", "b"], baseMeasure: 306.2, quantity: { measureUnit: "sqft" as const } };
    expect(measureBreakdown(line, label, (id) => byId.get(id))).toBe(
      "R-a 206.2 sqft + R-b 100 sqft = 306.2 sqft",
    );
    const rail = { regionIds: ["r"], baseMeasure: 20, quantity: { measureUnit: "rft" as const } };
    expect(measureBreakdown(rail, label, (id) => byId.get(id))).toBe("R-r 20 rft running length");
  });
});
