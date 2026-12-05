import { describe, expect, it } from "vitest";
import { nextRegionLabel } from "./region-labels";
import { isTypingTarget, resolveShortcut, type KeyLike } from "./shortcuts";
import { clampScale, fitView, screenToImage, imageToScreen, wheelZoomFactor, zoomAt } from "./view";

describe("nextRegionLabel", () => {
  it("numbers per type from the highest existing label", () => {
    expect(nextRegionLabel("wall", [])).toBe("Wall 1");
    const regions = [
      { type: "wall" as const, label: "Wall 1" },
      { type: "wall" as const, label: "Wall 4" },
      { type: "wall" as const, label: "Front wall" },
      { type: "window" as const, label: "Window 9" },
    ];
    expect(nextRegionLabel("wall", regions)).toBe("Wall 5");
    expect(nextRegionLabel("roof_edge", regions)).toBe("Roof edge 1");
  });
});

describe("view math", () => {
  it("fits and centers the image with padding", () => {
    expect(fitView({ width: 1064, height: 864 }, { width: 1000, height: 400 })).toEqual({ scale: 1, x: 32, y: 232 });
  });

  it("zooming keeps the anchor over the same image point", () => {
    const view = { scale: 2, x: 10, y: 20 };
    const anchor = { x: 110, y: 220 };
    const before = screenToImage(view, anchor);
    const next = zoomAt(view, 5, anchor);
    expect(imageToScreen(next, before)).toEqual(anchor);
  });

  it("clamps scale and converts wheel deltas", () => {
    expect(clampScale(20, { min: 0.1, max: 8 })).toBe(8);
    expect(clampScale(Number.NaN, { min: 0.1, max: 8 })).toBe(0.1);
    expect(wheelZoomFactor(-100, 0)).toBeGreaterThan(1);
    expect(wheelZoomFactor(3, 1)).toBeLessThan(1);
  });
});

function key(partial: Partial<KeyLike>): KeyLike {
  return { key: "", code: "", ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...partial };
}

describe("resolveShortcut", () => {
  it("maps history shortcuts on both platforms", () => {
    expect(resolveShortcut(key({ code: "KeyZ", key: "z", ctrlKey: true }))).toEqual({ type: "undo" });
    expect(resolveShortcut(key({ code: "KeyZ", key: "Z", metaKey: true, shiftKey: true }))).toEqual({ type: "redo" });
    expect(resolveShortcut(key({ code: "KeyY", key: "y", ctrlKey: true }))).toEqual({ type: "redo" });
    expect(resolveShortcut(key({ code: "Equal", key: "=", ctrlKey: true }))).toBeNull();
  });

  it("maps tools by physical key, zoom, delete, escape and help", () => {
    expect(resolveShortcut(key({ code: "KeyP", key: "п" }))).toEqual({ type: "tool", tool: "polygon" });
    expect(resolveShortcut(key({ code: "KeyV", key: "v", shiftKey: true }))).toBeNull();
    expect(resolveShortcut(key({ code: "Equal", key: "+", shiftKey: true }))).toEqual({ type: "zoom-in" });
    expect(resolveShortcut(key({ code: "Minus", key: "-" }))).toEqual({ type: "zoom-out" });
    expect(resolveShortcut(key({ code: "Digit0", key: "0" }))).toEqual({ type: "fit" });
    expect(resolveShortcut(key({ key: "Backspace" }))).toEqual({ type: "delete" });
    expect(resolveShortcut(key({ key: "Escape" }))).toEqual({ type: "escape" });
    expect(resolveShortcut(key({ code: "Slash", key: "?", shiftKey: true }))).toEqual({ type: "help" });
    expect(resolveShortcut(key({ code: "KeyP", key: "p", altKey: true }))).toBeNull();
  });

  it("isTypingTarget is false outside the DOM", () => {
    expect(isTypingTarget(null)).toBe(false);
  });
});
