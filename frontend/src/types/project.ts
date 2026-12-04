import { z } from "zod";
import { REGION_TYPES } from "@/data/region-types";

/**
 * Shared data contract for a project. Everything stored in Supabase jsonb
 * columns is validated with these schemas on the way in and out.
 *
 * Coordinates are always in "processed image" pixel space (the uploaded photo
 * after EXIF fix + downscale to max 1600px on the long side).
 */

export const SCHEMA_VERSION = 1 as const;

export const pointSchema = z.object({ x: z.number(), y: z.number() });
export type Point = z.infer<typeof pointSchema>;

/**
 * Run-length encoded binary mask, row-major. `counts` alternates runs of 0s
 * and 1s and always starts with a run of 0s (which may be 0 long).
 */
export const rleMaskSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  counts: z.array(z.number().int().nonnegative()),
});
export type RLEMask = z.infer<typeof rleMaskSchema>;

export const regionSourceSchema = z.enum(["polygon", "sam", "auto"]);
export type RegionSource = z.infer<typeof regionSourceSchema>;

export const regionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(REGION_TYPES),
  label: z.string(),
  source: regionSourceSchema,
  /** polygon vertices when drawn with the polygon tool, else null */
  polygon: z.array(pointSchema).nullable(),
  mask: rleMaskSchema,
  visible: z.boolean(),
  /** true for auto-detected regions the user has not accepted yet */
  suggested: z.boolean(),
  /** pillars only: how many faces get the material (default from settings) */
  pillarSides: z.number().positive().optional(),
  /** railings only: railing height in feet (default from settings) */
  railingHeightFt: z.number().positive().optional(),
});
export type Region = z.infer<typeof regionSchema>;

export const regionsBlobSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  items: z.array(regionSchema),
});
export type RegionsBlob = z.infer<typeof regionsBlobSchema>;

/** Four facade corners in image px, order: top-left, top-right, bottom-right, bottom-left. */
export const cornersSchema = z.tuple([
  pointSchema,
  pointSchema,
  pointSchema,
  pointSchema,
]);
export type Corners = z.infer<typeof cornersSchema>;

export const perspectiveSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  corners: cornersSchema.nullable(),
  /** user explicitly skipped perspective correction (H = identity) */
  skipped: z.boolean(),
});
export type Perspective = z.infer<typeof perspectiveSchema>;

export const referencePresetSchema = z.enum([
  "door_7ft",
  "floor_10ft",
  "window_4ft",
  "custom",
]);
export type ReferencePreset = z.infer<typeof referencePresetSchema>;

export const scaleSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  reference: z
    .object({
      p1: pointSchema,
      p2: pointSchema,
      lengthFt: z.number().positive(),
      preset: referencePresetSchema,
    })
    .nullable(),
  /** optional known total facade width, used as a cross-check */
  crossCheckWidthFt: z.number().positive().nullable(),
});
export type Scale = z.infer<typeof scaleSchema>;

export const assignmentSchema = z.object({
  materialId: z.string(),
  variantId: z.string().nullable(),
  /** blend strength 0..1, default 0.85 */
  strength: z.number().min(0).max(1),
});
export type Assignment = z.infer<typeof assignmentSchema>;

export const designSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  /** regionId -> material assignment */
  assignments: z.record(z.string(), assignmentSchema),
  /** storage path of an AI render generated for this design, if any */
  renderPath: z.string().nullable(),
});
export type Design = z.infer<typeof designSchema>;

export const designsBlobSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  items: z.array(designSchema),
});
export type DesignsBlob = z.infer<typeof designsBlobSchema>;

export const rateOverrideSchema = z.object({
  materialRate: z.number().nonnegative().optional(),
  laborRate: z.number().nonnegative().optional(),
});
export type RateOverride = z.infer<typeof rateOverrideSchema>;

/** materialId -> overridden rates */
export const rateOverridesSchema = z.record(z.string(), rateOverrideSchema);
export type RateOverrides = z.infer<typeof rateOverridesSchema>;

export const settingsSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  paintCoats: z.number().int().min(1).max(4),
  contingencyPct: z.number().min(0).max(50),
  gstEnabled: z.boolean(),
  gstPct: z.number().min(0).max(40),
  /** "apply the same design to N similar sides" */
  facadeMultiplier: z.number().int().min(1).max(8),
  defaultPillarSides: z.number().int().min(1).max(8),
  defaultRailingHeightFt: z.number().positive(),
});
export type ProjectSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: ProjectSettings = {
  schemaVersion: SCHEMA_VERSION,
  paintCoats: 2,
  contingencyPct: 5,
  gstEnabled: true,
  gstPct: 18,
  facadeMultiplier: 1,
  defaultPillarSides: 4,
  defaultRailingHeightFt: 3.5,
};

export const projectStatusSchema = z.enum(["draft", "estimated"]);
export type ProjectStatus = z.infer<typeof projectStatusSchema>;

/** A row of the `projects` table as returned by Supabase. */
export const projectRowSchema = z.object({
  id: z.uuid(),
  user_id: z.uuid(),
  name: z.string(),
  original_image_path: z.string().nullable(),
  thumbnail_path: z.string().nullable(),
  image_width: z.number().int().nullable(),
  image_height: z.number().int().nullable(),
  regions: regionsBlobSchema.nullable(),
  perspective: perspectiveSchema.nullable(),
  scale: scaleSchema.nullable(),
  designs: designsBlobSchema.nullable(),
  active_design_id: z.string().nullable(),
  rate_overrides: rateOverridesSchema.nullable(),
  settings: settingsSchema.nullable(),
  last_total: z.coerce.number().nullable(),
  status: projectStatusSchema,
  created_at: z.string(),
  updated_at: z.string(),
});
export type ProjectRow = z.infer<typeof projectRowSchema>;
