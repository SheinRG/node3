import { createDefaultProjectBlobs } from "@/lib/projects/defaults";
import type { ProjectPatch } from "@/lib/projects/api";
import { SCHEMA_VERSION, type ProjectRow } from "@/types/project";
import type { EditorDocument, EditorImage } from "./editor-types";

function imageFromRow(row: ProjectRow): EditorImage | null {
  const { original_image_path: path, image_width: width, image_height: height } = row;
  if (!path || !width || !height || width <= 0 || height <= 0) return null;
  return { path, width, height };
}

/** Builds the editor document from a validated row, filling any missing blobs with defaults. */
export function documentFromRow(row: ProjectRow, makeId?: () => string): EditorDocument {
  const defaults = createDefaultProjectBlobs(makeId);
  const designs = row.designs?.items.length ? row.designs.items : defaults.designs.items;
  const activeDesignId = designs.some((d) => d.id === row.active_design_id)
    ? (row.active_design_id as string)
    : designs[0].id;
  const image = imageFromRow(row);

  return {
    projectId: row.id,
    name: row.name,
    image,
    // Masks from another photo size can't be drawn; drop them rather than crash.
    regions: (row.regions?.items ?? []).filter(
      (r) => image !== null && r.mask.width === image.width && r.mask.height === image.height,
    ),
    perspective: row.perspective ?? defaults.perspective,
    scale: row.scale ?? defaults.scale,
    designs,
    activeDesignId,
    rateOverrides: row.rate_overrides ?? {},
    settings: row.settings ? { ...defaults.settings, ...row.settings } : defaults.settings,
  };
}

/** Everything the editor saves, as a validated-on-write project patch. */
export function toPatch(doc: EditorDocument, lastTotal: number | null): ProjectPatch {
  const total = lastTotal !== null && Number.isFinite(lastTotal) ? lastTotal : null;
  return {
    name: doc.name,
    original_image_path: doc.image?.path ?? null,
    image_width: doc.image?.width ?? null,
    image_height: doc.image?.height ?? null,
    regions: { schemaVersion: SCHEMA_VERSION, items: doc.regions },
    perspective: doc.perspective,
    scale: doc.scale,
    designs: { schemaVersion: SCHEMA_VERSION, items: doc.designs },
    active_design_id: doc.activeDesignId,
    rate_overrides: doc.rateOverrides,
    settings: doc.settings,
    last_total: total,
    status: total !== null && total > 0 ? "estimated" : "draft",
  };
}

/** Applies a saved patch (e.g. a local draft) on top of a row. */
export function mergePatch(row: ProjectRow, patch: ProjectPatch): ProjectRow {
  const merged: ProjectRow = { ...row };
  for (const [key, value] of Object.entries(patch) as [keyof ProjectPatch, unknown][]) {
    if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
  }
  return merged;
}
