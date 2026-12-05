import { describe, expect, it } from "vitest";
import { IDENTITY_MAT3, type Mat3 } from "@/types/geometry";
import type { Corners } from "@/types/project";
import { ACCURACY_BAND_PCT, accuracyBandPct } from "./accuracy";
import { calibrate } from "./calibration";
import {
  REFERENCE_PRESETS,
  REFERENCE_PRESET_LENGTH_FT,
  crossCheckScale,
  ftPerRectifiedPx,
  rectifiedLengthPx,
} from "./scale";

describe("reference presets", () => {
  it("use the standard lengths from the brief", () => {
    expect(REFERENCE_PRESET_LENGTH_FT).toEqual({ door_7ft: 7, floor_10ft: 10, window_4ft: 4 });
    expect(REFERENCE_PRESETS.map((p) => p.lengthFt)).toEqual([7, 10, 4]);
  });
});

describe("ftPerRectifiedPx", () => {
  it("divides the real length by the rectified pixel length", () => {
    const ref = { p1: { x: 100, y: 100 }, p2: { x: 100, y: 200 }, lengthFt: 7 };
    expect(ftPerRectifiedPx(ref, IDENTITY_MAT3)).toBeCloseTo(0.07, 12);
    const doubled: Mat3 = [2, 0, 0, 0, 2, 0, 0, 0, 1];
    expect(rectifiedLengthPx(ref.p1, ref.p2, doubled)).toBeCloseTo(200, 12);
    expect(ftPerRectifiedPx(ref, doubled)).toBeCloseTo(0.035, 12);
  });

  it("returns null for a zero-length line or an invalid real length", () => {
    const p = { x: 50, y: 50 };
    expect(ftPerRectifiedPx({ p1: p, p2: p, lengthFt: 7 }, IDENTITY_MAT3)).toBeNull();
    const p2 = { x: 50, y: 150 };
    for (const lengthFt of [0, -3, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(ftPerRectifiedPx({ p1: p, p2, lengthFt }, IDENTITY_MAT3)).toBeNull();
    }
  });
});

describe("crossCheckScale", () => {
  it("does not warn when the two references agree within 15%", () => {
    const r = crossCheckScale({ ftPerPx: 0.05, rectWidthPx: 800, knownWidthFt: 42 });
    expect(r?.measuredWidthFt).toBeCloseTo(40, 9);
    expect(r?.disagreementPct).toBeCloseTo((2 / 42) * 100, 9);
    expect(r?.warn).toBe(false);
  });

  it("warns above 15% disagreement", () => {
    const r = crossCheckScale({ ftPerPx: 0.05, rectWidthPx: 800, knownWidthFt: 50 });
    expect(r?.disagreementPct).toBeCloseTo(20, 9);
    expect(r?.warn).toBe(true);
  });

  it("returns null when there is nothing to compare", () => {
    expect(crossCheckScale({ ftPerPx: null, rectWidthPx: 800, knownWidthFt: 40 })).toBeNull();
    expect(crossCheckScale({ ftPerPx: 0.05, rectWidthPx: 800, knownWidthFt: null })).toBeNull();
    expect(crossCheckScale({ ftPerPx: 0.05, rectWidthPx: 0, knownWidthFt: 40 })).toBeNull();
  });
});

describe("accuracyBandPct", () => {
  it("is ±10% when calibrated, ±20% without perspective, +5 on a cross-check warning", () => {
    expect(accuracyBandPct({ perspectiveApplied: true, referenceSet: true, crossCheckWarn: false })).toBe(10);
    expect(accuracyBandPct({ perspectiveApplied: false, referenceSet: true, crossCheckWarn: false })).toBe(20);
    expect(accuracyBandPct({ perspectiveApplied: true, referenceSet: true, crossCheckWarn: true })).toBe(15);
    expect(accuracyBandPct({ perspectiveApplied: true, referenceSet: false, crossCheckWarn: false })).toBe(
      ACCURACY_BAND_PCT.uncorrected,
    );
  });
});

describe("calibrate", () => {
  const imageSize = { width: 1000, height: 800 };
  const corners: Corners = [
    { x: 100, y: 100 },
    { x: 900, y: 100 },
    { x: 900, y: 700 },
    { x: 100, y: 700 },
  ];
  const reference = { p1: { x: 200, y: 300 }, p2: { x: 200, y: 440 }, lengthFt: 7, preset: "door_7ft" as const };

  it("uses identity and ±20% when perspective is skipped", () => {
    const c = calibrate({
      perspective: { corners, skipped: true },
      scale: { reference, crossCheckWidthFt: 40 },
      imageSize,
    });
    expect(c.perspectiveApplied).toBe(false);
    expect(c.H).toEqual(IDENTITY_MAT3);
    expect(c.ftPerPx).toBeCloseTo(0.05, 12);
    expect(c.crossCheck).toBeNull();
    expect(c.accuracyPct).toBe(20);
  });

  it("gives ±10% with corners + reference, ±15% when the facade width disagrees", () => {
    const ok = calibrate({ perspective: { corners, skipped: false }, scale: { reference, crossCheckWidthFt: 40 }, imageSize });
    expect(ok.perspectiveApplied).toBe(true);
    expect(ok.crossCheck?.measuredWidthFt).toBeCloseTo(40, 6);
    expect(ok.accuracyPct).toBe(10);
    const off = calibrate({ perspective: { corners, skipped: false }, scale: { reference, crossCheckWidthFt: 60 }, imageSize });
    expect(off.crossCheck?.warn).toBe(true);
    expect(off.accuracyPct).toBe(15);
  });

  it("reports degenerate corners instead of throwing", () => {
    const bad: Corners = [corners[0], corners[2], corners[1], corners[3]];
    const c = calibrate({ perspective: { corners: bad, skipped: false }, scale: null, imageSize });
    expect(c.perspectiveApplied).toBe(false);
    expect(c.perspectiveError).toMatch(/convex/);
    expect(c.ftPerPx).toBeNull();
    expect(c.accuracyPct).toBe(20);
  });
});
