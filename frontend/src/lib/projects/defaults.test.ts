import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  designsBlobSchema,
  perspectiveSchema,
  regionsBlobSchema,
  scaleSchema,
  settingsSchema,
} from "@/types/project";
import {
  createDefaultProjectBlobs,
  DEFAULT_PROJECT_NAME,
  duplicateProjectName,
  normalizeProjectName,
  PROJECT_NAME_MAX,
  projectNameSchema,
} from "./defaults";

describe("createDefaultProjectBlobs", () => {
  it("produces blobs that pass the shared schemas", () => {
    const blobs = createDefaultProjectBlobs(() => "design-a");
    expect(regionsBlobSchema.parse(blobs.regions)).toEqual({ schemaVersion: 1, items: [] });
    expect(perspectiveSchema.parse(blobs.perspective)).toEqual({
      schemaVersion: 1,
      corners: null,
      skipped: false,
    });
    expect(scaleSchema.parse(blobs.scale)).toEqual({
      schemaVersion: 1,
      reference: null,
      crossCheckWidthFt: null,
    });
    expect(settingsSchema.parse(blobs.settings)).toEqual(DEFAULT_SETTINGS);
    expect(blobs.rate_overrides).toEqual({});
  });

  it("creates one default design and makes it active", () => {
    const blobs = createDefaultProjectBlobs(() => "design-a");
    const designs = designsBlobSchema.parse(blobs.designs);
    expect(designs.items).toEqual([
      { id: "design-a", name: "Design 1", assignments: {}, renderPath: null },
    ]);
    expect(blobs.active_design_id).toBe("design-a");
  });

  it("uses a fresh id and settings object every time", () => {
    const a = createDefaultProjectBlobs();
    const b = createDefaultProjectBlobs();
    expect(a.active_design_id).not.toBe(b.active_design_id);
    expect(a.settings).not.toBe(DEFAULT_SETTINGS);
  });
});

describe("project names", () => {
  it("normalises whitespace and falls back to the default", () => {
    expect(normalizeProjectName("  Villa   Rosa ")).toBe("Villa Rosa");
    expect(normalizeProjectName("   ")).toBe(DEFAULT_PROJECT_NAME);
    expect(normalizeProjectName(undefined)).toBe(DEFAULT_PROJECT_NAME);
    expect(normalizeProjectName("x".repeat(200))).toHaveLength(PROJECT_NAME_MAX);
  });

  it("numbers duplicates", () => {
    expect(duplicateProjectName("Villa")).toBe("Villa (copy)");
    expect(duplicateProjectName("Villa (copy)")).toBe("Villa (copy 2)");
    expect(duplicateProjectName("Villa (copy 2)")).toBe("Villa (copy 3)");
    expect(duplicateProjectName("y".repeat(PROJECT_NAME_MAX))).toHaveLength(PROJECT_NAME_MAX);
  });

  it("validates rename input", () => {
    expect(projectNameSchema.safeParse("  ").success).toBe(false);
    expect(projectNameSchema.safeParse("z".repeat(PROJECT_NAME_MAX + 1)).success).toBe(false);
    expect(projectNameSchema.parse("  Corner plot ")).toBe("Corner plot");
  });
});
