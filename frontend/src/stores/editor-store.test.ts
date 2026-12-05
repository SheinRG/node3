import { beforeEach, describe, expect, it } from "vitest";
import { makeRow, rect, region } from "./editor-fixtures";
import { pauseHistory, redo, resumeHistory, undo } from "./editor-history";
import { mergePatch, toPatch } from "./editor-persistence";
import { pickDocument, useEditorStore } from "./editor-store";

const store = () => useEditorStore.getState();
const history = () => useEditorStore.temporal.getState();

beforeEach(() => {
  store().load(makeRow(), { imageUrl: null });
});

describe("editor store", () => {
  it("loads a row, opens the furthest available step and starts with empty history", () => {
    expect(store()).toMatchObject({ name: "Villa", step: 2, activeDesignId: "d1", ownerId: makeRow().user_id });
    expect(history().pastStates).toHaveLength(0);

    store().load(makeRow({ original_image_path: null, image_width: null, image_height: null }), { imageUrl: null });
    expect(store().step).toBe(1);
  });

  it("creates an undo step for document changes only", () => {
    store().setHoveredRegion("x");
    store().setTool("polygon");
    store().zoomBy(2);
    expect(history().pastStates).toHaveLength(0);

    const id = store().addRegion({ type: "wall", source: "polygon", mask: rect() });
    expect(store().regions[0]).toMatchObject({ id, label: "Wall 1" });
    expect(history().pastStates).toHaveLength(1);

    undo();
    expect(store().regions).toHaveLength(0);
    redo();
    expect(store().regions[0].id).toBe(id);
  });

  it("does not track name changes", () => {
    store().setName("  New   name ");
    expect(store().name).toBe("New name");
    expect(history().pastStates).toHaveLength(0);
  });

  it("pauseHistory/resumeHistory turn a gesture into a single undo step", () => {
    const id = store().addRegion({ type: "wall", source: "polygon", mask: rect() });
    pauseHistory();
    for (let i = 0; i < 5; i++) store().setRegionMask(id, rect());
    pauseHistory(); // nested gestures collapse too
    store().updateRegion(id, { label: "Front wall" });
    resumeHistory();
    resumeHistory();
    expect(history().pastStates).toHaveLength(2);

    undo();
    expect(store().regions[0].label).toBe("Wall 1");
    expect(history().futureStates).toHaveLength(1);
  });

  it("a gesture without changes records nothing", () => {
    pauseHistory();
    resumeHistory();
    expect(history().pastStates).toHaveLength(0);
  });

  it("prunes selection when undo removes a selected region", () => {
    const id = store().addRegion({ type: "door", source: "sam", mask: rect() });
    store().selectRegion(id);
    store().setHoveredRegion(id);
    undo();
    expect(store().selectedRegionIds).toEqual([]);
    expect(store().hoveredRegionId).toBeNull();
  });

  it("asks for confirmation before removing several regions", () => {
    useEditorStore.setState({ regions: [region("a"), region("b")] });
    store().requestRemoveRegions(["a", "b"]);
    expect(store().pendingRegionRemoval).toEqual(["a", "b"]);
    expect(store().regions).toHaveLength(2);
    store().confirmRegionRemoval();
    expect(store().regions).toHaveLength(0);
    expect(store().pendingRegionRemoval).toBeNull();
  });

  it("selects additively", () => {
    store().selectRegion("a");
    store().selectRegion("b", true);
    expect(store().selectedRegionIds).toEqual(["a", "b"]);
    store().selectRegion("a", true);
    expect(store().selectedRegionIds).toEqual(["b"]);
    store().selectRegion(null);
    expect(store().selectedRegionIds).toEqual([]);
  });

  it("refuses locked steps", () => {
    expect(store().setStep(4)).toBe(false);
    expect(store().step).toBe(2);
    expect(store().setStep(1)).toBe(true);
    expect(store().step).toBe(1);
  });

  it("setImage clears regions and history", () => {
    store().addRegion({ type: "wall", source: "polygon", mask: rect() });
    store().setImage({ path: "new.jpg", width: 20, height: 10 }, "https://example.test/new.jpg", null);
    expect(store().regions).toEqual([]);
    expect(store().image).toEqual({ path: "new.jpg", width: 20, height: 10 });
    expect(history().pastStates).toHaveLength(0);
  });

  it("zooms within limits and fits the image", () => {
    store().setStageSize({ width: 200, height: 100 });
    expect(store().view).toEqual({ scale: 5, x: 75, y: 25 });
    store().zoomBy(1000);
    expect(store().view.scale).toBe(8);
    expect(store().viewFitted).toBe(false);
    store().fitToScreen();
    expect(store().view.scale).toBe(5);
  });

  it("serialises to a patch that round-trips through a row", () => {
    const id = store().addRegion({ type: "wall", source: "polygon", mask: rect() });
    store().assignMaterial([id], "paint", "ivory");
    store().setLastTotal(1500);
    const patch = toPatch(pickDocument(store()), store().lastTotal);
    expect(patch).toMatchObject({ status: "estimated", last_total: 1500, active_design_id: "d1" });
    expect(patch.regions?.items).toHaveLength(1);

    store().load(mergePatch(makeRow(), patch), { imageUrl: null });
    expect(store().regions[0].id).toBe(id);
    expect(store().designs[0].assignments[id]?.materialId).toBe("paint");
    expect(store().step).toBe(3);
  });
});
