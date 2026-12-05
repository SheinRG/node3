import { describe, expect, it } from "vitest";
import { REGION_TYPES, REGION_TYPE_META } from "@/data/region-types";
import { MATERIALS, MATERIAL_CATEGORIES, getMaterial, getVariant, isMaterialAllowed } from "./materials";

/** Brief's "Default sample rates" table: [materialRate, laborRate, wastagePct]. */
const BRIEF_RATES: Record<string, [number, number, number]> = {
  "paint-emulsion": [380, 14, 5],
  "texture-sand": [40, 22, 8],
  "texture-stucco": [40, 22, 8],
  "stone-slate": [170, 65, 10],
  "stone-sandstone": [170, 65, 10],
  "stone-ledge": [170, 65, 10],
  "tile-brick": [85, 45, 8],
  "tile-porcelain": [85, 45, 8],
  "panel-acp": [240, 75, 10],
  "panel-wood": [320, 90, 10],
  "railing-glass": [2200, 350, 3],
  "railing-ms": [850, 200, 5],
  "railing-ss": [1600, 250, 5],
};

describe("material catalog", () => {
  it("contains exactly the brief's materials at the brief's sample rates", () => {
    expect(MATERIALS.map((m) => m.id).sort()).toEqual(Object.keys(BRIEF_RATES).sort());
    for (const m of MATERIALS) {
      expect([m.materialRate, m.laborRate, m.wastagePct], m.id).toEqual(BRIEF_RATES[m.id]);
    }
  });

  it("has the paint parameters and 8 colours from the brief", () => {
    const paint = getMaterial("paint-emulsion");
    expect(paint?.params).toEqual({
      kind: "paint",
      coats: 2,
      coverageSqftPerLitrePerCoat: 120,
      primerCoverageSqftPerLitre: 150,
      primerRatePerLitre: 220,
      packSizesLitre: [1, 4, 10, 20],
    });
    expect(paint?.variants).toHaveLength(8);
  });

  it("uses 1×2 ft tiles in boxes of 5 and 8×4 ft panel sheets", () => {
    for (const id of ["tile-brick", "tile-porcelain"]) {
      expect(getMaterial(id)?.params).toEqual({ kind: "tile", tileWidthFt: 1, tileHeightFt: 2, piecesPerBox: 5 });
    }
    for (const id of ["panel-acp", "panel-wood"]) {
      expect(getMaterial(id)?.params).toEqual({ kind: "sheet", sheetWidthFt: 8, sheetHeightFt: 4 });
    }
  });

  it("is internally consistent", () => {
    for (const m of MATERIALS) {
      expect(MATERIAL_CATEGORIES).toContain(m.category);
      expect(m.variants.length, m.id).toBeGreaterThan(0);
      expect(new Set(m.variants.map((v) => v.id)).size, m.id).toBe(m.variants.length);
      for (const v of m.variants) expect(v.color, `${m.id}/${v.id}`).toMatch(/^#[0-9A-F]{6}$/i);
      for (const t of m.allowedRegionTypes) {
        expect(REGION_TYPES).toContain(t);
        expect(REGION_TYPE_META[t].isOpening, `${m.id} on ${t}`).toBe(false);
      }
      expect(m.description.length).toBeGreaterThan(20);
      expect(m.suitability.length).toBeGreaterThan(20);
      // railing materials go on railings, and only there
      expect(m.category === "railing", m.id).toBe(m.allowedRegionTypes.includes("railing"));
    }
  });

  it("looks materials and variants up and checks allowed combinations", () => {
    const stone = getMaterial("stone-slate");
    expect(stone?.name).toBe("Slate grey stone cladding");
    expect(getMaterial("nope")).toBeUndefined();
    expect(stone && isMaterialAllowed(stone, "pillar")).toBe(true);
    expect(stone && isMaterialAllowed(stone, "railing")).toBe(false);
    const glass = getMaterial("railing-glass");
    expect(glass && isMaterialAllowed(glass, "wall")).toBe(false);
    const paint = getMaterial("paint-emulsion");
    expect(paint && getVariant(paint, "sage")?.name).toBe("Sage");
    expect(paint && getVariant(paint, null)).toBeUndefined();
  });
});
