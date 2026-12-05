import { describe, expect, it } from "vitest";
import {
  furthestAvailableStep,
  getStepAvailability,
  type StepAvailabilityInput,
} from "./step-availability";

const reference = { p1: { x: 0, y: 0 }, p2: { x: 0, y: 10 }, lengthFt: 7, preset: "door_7ft" as const };

function input(extra: Partial<StepAvailabilityInput> = {}): StepAvailabilityInput {
  return {
    image: null,
    qualityReport: null,
    regions: [],
    scale: { reference: null },
    designs: [{ id: "d1", assignments: {} }],
    activeDesignId: "d1",
    ...extra,
  };
}

const assigned = { materialId: "paint", variantId: null, strength: 0.85 };

describe("getStepAvailability", () => {
  it("only Upload is open for a new project", () => {
    const a = getStepAvailability(input());
    expect(a[1]).toEqual({ available: true, complete: false, reason: null });
    expect(a[2].available).toBe(false);
    expect(a[2].reason).toMatch(/upload a photo/i);
    // later steps report the first missing prerequisite
    expect(a[5].reason).toBe(a[2].reason);
    expect(furthestAvailableStep(a)).toBe(1);
  });

  it("a rejected photo blocks Regions; a warning does not", () => {
    const image = { path: "p" };
    expect(getStepAvailability(input({ image, qualityReport: { overall: "reject" } }))[2]).toMatchObject({
      available: false,
      reason: expect.stringMatching(/can't be used/),
    });
    expect(getStepAvailability(input({ image, qualityReport: { overall: "warn" } }))[2].available).toBe(true);
    expect(getStepAvailability(input({ image }))[1].complete).toBe(true);
  });

  it("Scale needs an accepted region (suggestions don't count)", () => {
    const base = { image: { path: "p" } };
    expect(getStepAvailability(input({ ...base, regions: [{ id: "a", suggested: true }] }))[3].available).toBe(false);
    expect(getStepAvailability(input({ ...base, regions: [{ id: "a", suggested: false }] }))[3].available).toBe(true);
  });

  it("Design needs a reference scale; perspective is optional", () => {
    const base = { image: { path: "p" }, regions: [{ id: "a", suggested: false }] };
    expect(getStepAvailability(input(base))[4].reason).toMatch(/reference/);
    expect(getStepAvailability(input({ ...base, scale: { reference } }))[4].available).toBe(true);
  });

  it("Estimate needs an assignment on an accepted region in the active design", () => {
    const base = { image: { path: "p" }, regions: [{ id: "a", suggested: false }], scale: { reference } };
    const otherDesign = input({
      ...base,
      designs: [
        { id: "d1", assignments: {} },
        { id: "d2", assignments: { a: assigned } },
      ],
    });
    expect(getStepAvailability(otherDesign)[5].available).toBe(false);
    const stale = input({ ...base, designs: [{ id: "d1", assignments: { ghost: assigned } }] });
    expect(getStepAvailability(stale)[5].available).toBe(false);
    const ready = getStepAvailability(input({ ...base, designs: [{ id: "d1", assignments: { a: assigned } }] }));
    expect(ready[5]).toEqual({ available: true, complete: true, reason: null });
    expect(furthestAvailableStep(ready)).toBe(5);
  });
});
