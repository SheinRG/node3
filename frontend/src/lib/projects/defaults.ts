import { z } from "zod";
import {
  DEFAULT_SETTINGS,
  SCHEMA_VERSION,
  type DesignsBlob,
  type Perspective,
  type ProjectSettings,
  type RateOverrides,
  type RegionsBlob,
  type Scale,
} from "@/types/project";

export const DEFAULT_PROJECT_NAME = "Untitled project";
export const DEFAULT_DESIGN_NAME = "Design 1";
export const PROJECT_NAME_MAX = 80;

export const projectNameSchema = z
  .string()
  .trim()
  .min(1, "Give your project a name.")
  .max(PROJECT_NAME_MAX, `Keep the name under ${PROJECT_NAME_MAX} characters.`);

/** jsonb columns of a brand new project. */
export interface DefaultProjectBlobs {
  regions: RegionsBlob;
  perspective: Perspective;
  scale: Scale;
  designs: DesignsBlob;
  active_design_id: string;
  settings: ProjectSettings;
  rate_overrides: RateOverrides;
}

export function createDefaultProjectBlobs(
  makeId: () => string = () => crypto.randomUUID(),
): DefaultProjectBlobs {
  const designId = makeId();
  return {
    regions: { schemaVersion: SCHEMA_VERSION, items: [] },
    perspective: { schemaVersion: SCHEMA_VERSION, corners: null, skipped: false },
    scale: { schemaVersion: SCHEMA_VERSION, reference: null, crossCheckWidthFt: null },
    designs: {
      schemaVersion: SCHEMA_VERSION,
      items: [{ id: designId, name: DEFAULT_DESIGN_NAME, assignments: {}, renderPath: null }],
    },
    active_design_id: designId,
    settings: { ...DEFAULT_SETTINGS },
    rate_overrides: {},
  };
}

/** Collapses whitespace and falls back to the default name; never throws. */
export function normalizeProjectName(name?: string | null): string {
  const clean = (name ?? "").replace(/\s+/g, " ").trim();
  if (!clean) return DEFAULT_PROJECT_NAME;
  return clean.slice(0, PROJECT_NAME_MAX).trim();
}

/** "Villa" -> "Villa (copy)" -> "Villa (copy 2)" -> "Villa (copy 3)" */
export function duplicateProjectName(name: string): string {
  const clean = normalizeProjectName(name);
  const match = /^(.*) \(copy(?: (\d+))?\)$/.exec(clean);
  const base = match ? match[1] : clean;
  const suffix = match ? ` (copy ${Number(match[2] ?? "1") + 1})` : " (copy)";
  return `${base.slice(0, PROJECT_NAME_MAX - suffix.length).trim()}${suffix}`;
}
