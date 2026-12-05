import { describe, expect, it } from "vitest";
import { DetectionParseError, MAX_DETECTIONS, parseDetections, toPixelDetection } from "./detections.js";

// A 2000 x 1000 image makes the 0-1000 -> pixel math easy to read.
const W = 2000;
const H = 1000;

describe("toPixelDetection", () => {
  it("converts [ymin, xmin, ymax, xmax] / 1000 to [x1, y1, x2, y2] pixels", () => {
    const detection = toPixelDetection({ type: "window", box_2d: [100, 200, 300, 400], point_2d: [250, 300] }, W, H);
    expect(detection).toEqual({ type: "window", box: [400, 100, 800, 300], point: [600, 250] });
  });

  it("uses the box center when the point is missing", () => {
    const detection = toPixelDetection({ type: "door", box_2d: [500, 100, 900, 200] }, W, H);
    expect(detection?.point).toEqual([300, 700]);
  });

  it("uses the box center when the point lies outside the box", () => {
    const detection = toPixelDetection({ type: "door", box_2d: [500, 100, 900, 200], point_2d: [10, 10] }, W, H);
    expect(detection?.point).toEqual([300, 700]);
  });

  it("clamps coordinates to the image", () => {
    const detection = toPixelDetection({ type: "wall", box_2d: [-50, -10, 1100, 1000.4] }, W, H);
    expect(detection?.box).toEqual([0, 0, 2000, 1000]);
  });

  it("fixes swapped min/max values", () => {
    const detection = toPixelDetection({ type: "pillar", box_2d: [300, 400, 100, 200] }, W, H);
    expect(detection?.box).toEqual([400, 100, 800, 300]);
  });

  it("normalizes type spelling and rejects unknown types", () => {
    expect(toPixelDetection({ type: "Roof Edge", box_2d: [0, 0, 100, 100] }, W, H)?.type).toBe("roof_edge");
    expect(toPixelDetection({ type: "chimney", box_2d: [0, 0, 100, 100] }, W, H)).toBeNull();
  });

  it("drops boxes that are empty after clamping", () => {
    expect(toPixelDetection({ type: "wall", box_2d: [100, 100, 100, 400] }, W, H)).toBeNull();
    expect(toPixelDetection({ type: "wall", box_2d: [1200, 0, 1500, 500] }, W, H)).toBeNull();
  });
});

describe("parseDetections", () => {
  it("parses the { detections: [...] } object we ask for", () => {
    const text = JSON.stringify({
      detections: [
        { type: "wall", box_2d: [0, 0, 1000, 1000], point_2d: [500, 500] },
        { type: "gate", box_2d: [600, 50, 1000, 250] },
      ],
    });
    expect(parseDetections(text, W, H)).toEqual([
      { type: "wall", box: [0, 0, 2000, 1000], point: [1000, 500] },
      { type: "gate", box: [100, 600, 500, 1000], point: [300, 800] },
    ]);
  });

  it("also accepts a bare array and a ```json fence", () => {
    const text = '```json\n[{"type":"door","box_2d":[0,0,500,500]}]\n```';
    expect(parseDetections(text, W, H)).toHaveLength(1);
  });

  it("drops invalid items but keeps the valid ones", () => {
    const text = JSON.stringify({
      detections: [
        { type: "window", box_2d: [100, 100, 200, 200] },
        { type: "window", box_2d: [100, 100, 200] },
        { type: "window", box_2d: ["a", 1, 2, 3] },
        { type: "spaceship", box_2d: [100, 100, 200, 200] },
        { box_2d: [100, 100, 200, 200] },
        "not an object",
        null,
      ],
    });
    expect(parseDetections(text, W, H)).toHaveLength(1);
  });

  it("caps the number of detections", () => {
    const items = Array.from({ length: MAX_DETECTIONS + 20 }, () => ({ type: "window", box_2d: [0, 0, 100, 100] }));
    expect(parseDetections(JSON.stringify(items), W, H)).toHaveLength(MAX_DETECTIONS);
  });

  it("throws DetectionParseError for text that is not JSON or has the wrong shape", () => {
    expect(() => parseDetections("I found 3 windows", W, H)).toThrow(DetectionParseError);
    expect(() => parseDetections('{"items": []}', W, H)).toThrow(DetectionParseError);
  });
});
