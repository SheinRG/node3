import { describe, expect, it } from "vitest";
import { getMaterial } from "@/data/materials";
import type { Material } from "@/types/material";
import { describePacks, optimalPacks } from "./packs";
import { computeQuantity } from "./quantities";

function material(id: string): Material {
  const m = getMaterial(id);
  if (!m) throw new Error(`missing test material ${id}`);
  return m;
}

const paint = material("paint-emulsion");
const area = (areaSqft: number) => ({ areaSqft, lengthRft: null });

describe("optimalPacks", () => {
  const sizes = [1, 4, 10, 20];
  const packs = (litres: number, s = sizes) =>
    optimalPacks(litres, s).packs.map((p) => `${p.count}x${p.sizeLitres}`).join("+");

  it("buys exact pack sizes as a single pack", () => {
    expect(packs(1)).toBe("1x1");
    expect(packs(4)).toBe("1x4");
    expect(packs(10)).toBe("1x10");
    expect(packs(20)).toBe("1x20");
  });

  it("minimises total litres first, then the number of packs", () => {
    expect(packs(7.21)).toBe("2x4");
    expect(packs(3.2)).toBe("1x4"); // 4 L: one pack beats four 1 L packs
    expect(packs(2.5)).toBe("3x1"); // 3 L beats a 4 L pack (less paint bought)
    expect(packs(9)).toBe("2x4+1x1");
    expect(packs(11)).toBe("1x10+1x1");
    expect(packs(24)).toBe("1x20+1x4");
    expect(packs(5, [4, 10])).toBe("2x4"); // 8 L beats one 10 L pack
    const plan = optimalPacks(15, sizes);
    expect([plan.totalLitres, plan.packCount]).toEqual([15, 3]);
  });

  it("handles zero, invalid and very large needs without throwing", () => {
    for (const bad of [0, -4, Number.NaN, Number.NEGATIVE_INFINITY]) {
      expect(optimalPacks(bad, sizes)).toEqual({ packs: [], totalLitres: 0, packCount: 0 });
    }
    expect(optimalPacks(Number.POSITIVE_INFINITY, sizes).totalLitres).toBe(0);
    const huge = optimalPacks(250_000.5, sizes);
    expect(huge.totalLitres).toBeGreaterThanOrEqual(250_000.5);
    expect(optimalPacks(3, []).packs).toEqual([{ sizeLitres: 1, count: 3 }]);
  });

  it("describes a plan for the 'show the math' popover", () => {
    expect(describePacks(optimalPacks(11, sizes))).toBe("1 × 10 L + 1 × 1 L (11 L)");
    expect(describePacks(optimalPacks(0, sizes))).toBe("nothing to buy");
  });
});

describe("computeQuantity: paint", () => {
  it("computes litres, packs, primer and costs with the formulas shown", () => {
    const q = computeQuantity(paint, area(412), { coats: 2 });
    expect(q.quantity).toBeCloseTo(7.21, 9);
    expect(q.unit).toBe("litre");
    expect(q.purchase.packs).toEqual([{ sizeLitres: 4, count: 2 }]);
    expect(q.purchase.count).toBe(8);
    expect(q.primer?.litresNeeded).toBeCloseTo(412 / 150, 9);
    expect(q.primer?.litresPurchased).toBe(3);
    expect(q.materialCost).toBe(8 * 380 + 3 * 220);
    expect(q.laborCost).toBe(412 * 14);
    expect(q.totalCost).toBe(3700 + 5768);
    expect(q.formulas.quantity).toBe("412 sqft × 2 coats ÷ 120 sqft/L × 1.05 = 7.21 L → 2 × 4 L (8 L)");
    expect(q.formulas.primer).toBe("412 sqft ÷ 150 sqft/L = 2.75 L → 3 × 1 L (3 L)");
    expect(q.formulas.materialCost).toBe("8 L × ₹380/L + 3 L primer × ₹220/L = ₹3,700");
    expect(q.formulas.laborCost).toBe("412 sqft × ₹14/sqft = ₹5,768");
    expect(q.formulas.measure).toBeNull();
  });

  it("takes the number of coats from project settings", () => {
    const q = computeQuantity(paint, area(412), { coats: 3 });
    expect(q.quantity).toBeCloseTo(10.815, 9);
    expect(q.purchase.packs).toEqual([
      { sizeLitres: 10, count: 1 },
      { sizeLitres: 1, count: 1 },
    ]);
    expect(q.formulas.quantity).toContain("× 3 coats");
  });

  it("applies the facade multiplier and says so", () => {
    const q = computeQuantity(paint, area(206), { facadeMultiplier: 2 });
    expect(q.measure).toBe(412);
    expect(q.purchase.count).toBe(8);
    expect(q.formulas.measure).toBe("206 sqft × 2 similar sides = 412 sqft");
  });

  it("uses overridden rates, ignoring invalid overrides", () => {
    const q = computeQuantity(paint, area(412), { materialRate: 400, laborRate: 0 });
    expect(q.materialCost).toBe(8 * 400 + 3 * 220);
    expect(q.laborCost).toBe(0);
    const bad = computeQuantity(paint, area(412), { materialRate: -5, laborRate: Number.NaN });
    expect(bad.materialRate).toBe(380);
    expect(bad.laborRate).toBe(14);
  });
});

describe("computeQuantity: area, tile, sheet, railing", () => {
  it("texture and stone: sqft = area × (1 + wastage)", () => {
    const t = computeQuantity(material("texture-sand"), area(100));
    expect([t.quantity, t.materialCost, t.laborCost]).toEqual([108, 4320, 2200]);
    expect(t.formulas.quantity).toBe("100 sqft × 1.08 = 108 sqft");
    const s = computeQuantity(material("stone-slate"), area(100));
    expect([s.quantity, s.materialCost, s.laborCost]).toEqual([110, 18700, 6500]);
  });

  it("tiles: pieces with wastage, whole boxes bought", () => {
    const tiles = material("tile-brick");
    const exact = computeQuantity(tiles, area(100)); // 100 / 2 × 1.08 = 54 exactly
    expect(exact.quantity).toBe(54);
    expect(exact.purchase).toMatchObject({ count: 11, unit: "box", billedQuantity: 110, summary: "11 boxes (55 pcs)" });
    expect(exact.materialCost).toBe(110 * 85);
    expect(exact.laborCost).toBe(4500);
    expect(exact.formulas.materialCost).toBe("11 boxes × 5 pcs × 2 sqft × ₹85/sqft = ₹9,350");

    const q = computeQuantity(tiles, area(412.4)); // 222.7 -> 223 pcs -> 45 boxes
    expect(q.quantity).toBe(223);
    expect(q.purchase.count).toBe(45);
    expect(q.materialCost).toBe(45 * 5 * 2 * 85);
    expect(q.formulas.quantity).toBe("412.4 sqft ÷ 2 sqft/tile × 1.08 = 222.7 → 223 pcs → 45 boxes of 5");
  });

  it("sheets: ceil(area × (1 + wastage) ÷ sheet area)", () => {
    const acp = computeQuantity(material("panel-acp"), area(100));
    expect([acp.quantity, acp.materialCost, acp.laborCost]).toEqual([4, 4 * 32 * 240, 7500]);
    expect(acp.formulas.quantity).toBe("100 sqft × 1.1 ÷ 32 sqft/sheet = 3.44 → 4 sheets");
    // 320 × 1.1 / 32 is 11.000000000000002 in floating point: still 11 sheets
    expect(computeQuantity(material("panel-wood"), area(320)).quantity).toBe(11);
  });

  it("railings: rft = length × (1 + wastage), labor on the length", () => {
    const q = computeQuantity(material("railing-glass"), { areaSqft: 999, lengthRft: 20 });
    expect(q.measureUnit).toBe("rft");
    expect(q.quantity).toBeCloseTo(20.6, 9);
    expect(q.materialCost).toBe(45320);
    expect(q.laborCost).toBe(7000);
    expect(q.formulas.quantity).toBe("20 rft × 1.03 = 20.6 rft");
    expect(q.formulas.laborCost).toBe("20 rft × ₹350/rft = ₹7,000");
    expect(computeQuantity(material("railing-ms"), { areaSqft: 50, lengthRft: null }).totalCost).toBe(0);
  });
});

describe("computeQuantity: invalid measures", () => {
  const ids = ["paint-emulsion", "texture-stucco", "stone-ledge", "tile-porcelain", "panel-acp", "railing-ss"];
  const inputs = [0, -50, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];

  it("treats zero / negative / NaN / Infinity as 0 and never throws", () => {
    for (const id of ids) {
      for (const n of inputs) {
        const q = computeQuantity(material(id), { areaSqft: n, lengthRft: n });
        expect(q.measure).toBe(0);
        expect(q.quantity).toBe(0);
        expect(q.purchase.count).toBe(0);
        expect(q.materialCost).toBe(0);
        expect(q.laborCost).toBe(0);
        expect(q.totalCost).toBe(0);
        expect(q.formulas.quantity.length).toBeGreaterThan(0);
      }
    }
  });

  it("survives broken catalog parameters", () => {
    const broken: Material = {
      ...paint,
      wastagePct: Number.NaN,
      materialRate: -1,
      params: { kind: "paint", coats: 0, coverageSqftPerLitrePerCoat: 0, primerCoverageSqftPerLitre: 0, primerRatePerLitre: 0, packSizesLitre: [] },
    };
    const q = computeQuantity(broken, area(100));
    expect(q.quantity).toBe(0);
    expect(q.materialCost).toBe(0);
    expect(q.laborCost).toBe(1400);
  });
});
