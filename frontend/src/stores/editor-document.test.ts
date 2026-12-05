import { describe, expect, it } from "vitest";
import * as ops from "./editor-document";
import { makeDoc, rect, region } from "./editor-fixtures";

const assignment = { materialId: "paint", variantId: "ivory", strength: 0.85 };

describe("region reducers", () => {
  it("creates regions with the next label and defaults", () => {
    const doc = makeDoc({ regions: [{ ...region("a"), label: "Wall 1" }] });
    const created = ops.createRegion(doc, { type: "wall", source: "sam", mask: rect() }, "b");
    expect(created).toMatchObject({ id: "b", label: "Wall 2", visible: true, suggested: false, polygon: null });
    expect(ops.addRegion(doc, created).regions.map((r) => r.id)).toEqual(["a", "b"]);
  });

  it("ignores duplicate ids and no-op updates", () => {
    const doc = makeDoc({ regions: [region("a")] });
    expect(ops.addRegion(doc, region("a"))).toBe(doc);
    expect(ops.updateRegion(doc, "a", { visible: true })).toBe(doc);
    expect(ops.updateRegion(doc, "missing", { visible: false })).toBe(doc);
  });

  it("removing a region removes its assignments in every design", () => {
    const doc = makeDoc({
      regions: [region("a"), region("b")],
      designs: [
        { id: "d1", name: "One", assignments: { a: assignment, b: assignment }, renderPath: null },
        { id: "d2", name: "Two", assignments: { a: assignment }, renderPath: null },
      ],
    });
    const next = ops.removeRegions(doc, ["a"]);
    expect(next.regions.map((r) => r.id)).toEqual(["b"]);
    expect(Object.keys(next.designs[0].assignments)).toEqual(["b"]);
    expect(next.designs[1].assignments).toEqual({});
    expect(ops.removeRegions(doc, ["zzz"])).toBe(doc);
  });

  it("reorders within bounds", () => {
    const doc = makeDoc({ regions: [region("a"), region("b"), region("c")] });
    expect(ops.reorderRegion(doc, "a", 2).regions.map((r) => r.id)).toEqual(["b", "c", "a"]);
    expect(ops.reorderRegion(doc, "c", -5).regions.map((r) => r.id)).toEqual(["c", "a", "b"]);
    expect(ops.reorderRegion(doc, "b", 1)).toBe(doc);
  });

  it("setRegionMask drops a stale polygon unless one is given", () => {
    const doc = makeDoc({ regions: [region("a", "wall", { polygon: [{ x: 0, y: 0 }] })] });
    const mask = rect();
    expect(ops.setRegionMask(doc, "a", mask).regions[0]).toMatchObject({ mask, polygon: null });
    const poly = [{ x: 1, y: 1 }];
    expect(ops.setRegionMask(doc, "a", mask, poly).regions[0].polygon).toBe(poly);
  });

  it("retyping relabels", () => {
    const doc = makeDoc({
      regions: [
        { ...region("a"), label: "Wall 1" },
        { ...region("w", "window"), label: "Window 1" },
      ],
    });
    const next = ops.setRegionType(doc, "a", "window");
    expect(next.regions[0]).toMatchObject({ type: "window", label: "Window 2" });
    expect(ops.setRegionType(doc, "a", "wall")).toBe(doc);
  });

  it("toggles visibility", () => {
    const doc = makeDoc({ regions: [region("a")] });
    expect(ops.toggleRegionVisibility(doc, "a").regions[0].visible).toBe(false);
  });

  it("accepts and rejects suggestions one by one or all at once", () => {
    const doc = makeDoc({
      regions: [region("a", "wall", { suggested: true }), region("b", "door", { suggested: true }), region("c")],
    });
    expect(ops.acceptSuggested(doc, "a").regions.map((r) => r.suggested)).toEqual([false, true, false]);
    expect(ops.acceptSuggested(doc, null).regions.every((r) => !r.suggested)).toBe(true);
    expect(ops.rejectSuggested(doc, "b").regions.map((r) => r.id)).toEqual(["a", "c"]);
    expect(ops.rejectSuggested(doc, null).regions.map((r) => r.id)).toEqual(["c"]);
    expect(ops.acceptSuggested(makeDoc(), null)).toEqual(makeDoc());
  });
});

describe("design reducers", () => {
  it("adds designs with the next free name and activates them", () => {
    const next = ops.addDesign(makeDoc(), "d2");
    expect(next.designs[1]).toMatchObject({ id: "d2", name: "Design 2", assignments: {} });
    expect(next.activeDesignId).toBe("d2");
  });

  it("duplicates assignments into a new active design", () => {
    const doc = makeDoc({
      regions: [region("a")],
      designs: [{ id: "d1", name: "Warm", assignments: { a: assignment }, renderPath: "x.jpg" }],
    });
    const next = ops.duplicateDesign(doc, "d1", "d2");
    expect(next.designs[1]).toMatchObject({ id: "d2", name: "Warm copy", renderPath: null });
    expect(next.designs[1].assignments).toEqual({ a: assignment });
    expect(next.designs[1].assignments).not.toBe(doc.designs[0].assignments);
    expect(next.activeDesignId).toBe("d2");
  });

  it("renames with trimming and ignores blank names", () => {
    expect(ops.renameDesign(makeDoc(), "d1", "  Modern   Grey ").designs[0].name).toBe("Modern Grey");
    const doc = makeDoc();
    expect(ops.renameDesign(doc, "d1", "   ")).toBe(doc);
  });

  it("never deletes the last design and re-activates a neighbour", () => {
    const single = makeDoc();
    expect(ops.deleteDesign(single, "d1")).toBe(single);
    const doc = ops.addDesign(ops.addDesign(makeDoc(), "d2"), "d3");
    const next = ops.deleteDesign({ ...doc, activeDesignId: "d2" }, "d2");
    expect(next.designs.map((d) => d.id)).toEqual(["d1", "d3"]);
    expect(next.activeDesignId).toBe("d3");
    expect(ops.deleteDesign({ ...doc, activeDesignId: "d1" }, "d3").activeDesignId).toBe("d1");
  });

  it("switches only to existing designs", () => {
    const doc = makeDoc();
    expect(ops.setActiveDesign(doc, "nope")).toBe(doc);
  });

  it("assigns materials to known regions in the active design, keeping strength", () => {
    const doc = makeDoc({ regions: [region("a"), region("b")] });
    const one = ops.assignMaterial(doc, ["a", "ghost"], "paint", "ivory");
    expect(one.designs[0].assignments).toEqual({ a: { materialId: "paint", variantId: "ivory", strength: 0.85 } });
    const weaker = ops.setAssignmentStrength(one, ["a"], 0.4);
    const two = ops.assignMaterial(weaker, ["a", "b"], "stone", null);
    expect(two.designs[0].assignments.a).toEqual({ materialId: "stone", variantId: null, strength: 0.4 });
    expect(two.designs[0].assignments.b.strength).toBe(0.85);
    expect(ops.assignMaterial(doc, ["ghost"], "paint", null)).toBe(doc);
  });

  it("clamps strength and clears assignments", () => {
    const doc = ops.assignMaterial(makeDoc({ regions: [region("a")] }), ["a"], "paint", null);
    expect(ops.setAssignmentStrength(doc, ["a"], 4).designs[0].assignments.a.strength).toBe(1);
    expect(ops.clearAssignment(doc, ["a"]).designs[0].assignments).toEqual({});
    expect(ops.clearAssignment(makeDoc(), ["a"])).toEqual(makeDoc());
  });
});

describe("rates, settings, perspective and image", () => {
  it("merges, removes and resets rate overrides", () => {
    const one = ops.setRateOverride(makeDoc(), "paint", { materialRate: 400 });
    const two = ops.setRateOverride(one, "paint", { laborRate: 15 });
    expect(two.rateOverrides).toEqual({ paint: { materialRate: 400, laborRate: 15 } });
    expect(ops.setRateOverride(two, "paint", { laborRate: 15 })).toBe(two);
    expect(ops.setRateOverride(two, "paint", null).rateOverrides).toEqual({});
    const both = ops.setRateOverride(two, "stone", { materialRate: 1 });
    expect(Object.keys(ops.resetRates(both, "stone").rateOverrides)).toEqual(["paint"]);
    expect(ops.resetRates(both).rateOverrides).toEqual({});
  });

  it("patches settings, perspective and scale, skipping no-ops", () => {
    const doc = makeDoc();
    expect(ops.updateSettings(doc, { gstEnabled: false }).settings.gstEnabled).toBe(false);
    expect(ops.updateSettings(doc, { gstEnabled: true })).toBe(doc);
    expect(ops.setPerspective(doc, { skipped: true }).perspective.skipped).toBe(true);
    expect(ops.setScale(doc, { crossCheckWidthFt: 30 }).scale.crossCheckWidthFt).toBe(30);
  });

  it("a new photo clears regions, perspective, scale and assignments", () => {
    const doc = makeDoc({
      regions: [region("a")],
      perspective: { schemaVersion: 1, corners: null, skipped: true },
      scale: { schemaVersion: 1, reference: { p1: { x: 0, y: 0 }, p2: { x: 0, y: 5 }, lengthFt: 7, preset: "door_7ft" }, crossCheckWidthFt: 20 },
      designs: [{ id: "d1", name: "One", assignments: { a: assignment }, renderPath: "r.jpg" }],
    });
    const next = ops.setImage(doc, { path: "p", width: 20, height: 10 });
    expect(next.image).toEqual({ path: "p", width: 20, height: 10 });
    expect(next.regions).toEqual([]);
    expect(next.perspective.skipped).toBe(false);
    expect(next.scale).toMatchObject({ reference: null, crossCheckWidthFt: null });
    expect(next.designs[0]).toMatchObject({ assignments: {}, renderPath: null, name: "One" });
  });
});
