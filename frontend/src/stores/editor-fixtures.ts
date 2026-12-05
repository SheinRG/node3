import type { RegionType } from "@/data/region-types";
import { DEFAULT_SETTINGS, SCHEMA_VERSION, type ProjectRow, type Region, type RLEMask } from "@/types/project";
import type { EditorDocument } from "./editor-types";

/** Test fixtures for editor store / reducer tests. */

export const PROJECT_ID = "6f1c2a4e-8b7d-4c3a-9e2f-1a2b3c4d5e6f";
export const USER_ID = "0d9e8f7a-6b5c-4d3e-8f1a-2b3c4d5e6f70";

export function rect(width = 10, height = 10): RLEMask {
  // a 2x2 block in the top-left corner
  return { width, height, counts: [0, 2, width - 2, 2, width * height - width - 2] };
}

export function region(id: string, type: RegionType = "wall", extra: Partial<Region> = {}): Region {
  return {
    id,
    type,
    label: `${type} ${id}`,
    source: "polygon",
    polygon: null,
    mask: rect(),
    visible: true,
    suggested: false,
    ...extra,
  };
}

export function makeDoc(extra: Partial<EditorDocument> = {}): EditorDocument {
  return {
    projectId: PROJECT_ID,
    name: "Villa",
    image: { path: `${USER_ID}/${PROJECT_ID}/original.jpg`, width: 10, height: 10 },
    regions: [],
    perspective: { schemaVersion: SCHEMA_VERSION, corners: null, skipped: false },
    scale: { schemaVersion: SCHEMA_VERSION, reference: null, crossCheckWidthFt: null },
    designs: [{ id: "d1", name: "Design 1", assignments: {}, renderPath: null }],
    activeDesignId: "d1",
    rateOverrides: {},
    settings: DEFAULT_SETTINGS,
    ...extra,
  };
}

export function makeRow(extra: Partial<ProjectRow> = {}): ProjectRow {
  return {
    id: PROJECT_ID,
    user_id: USER_ID,
    name: "Villa",
    original_image_path: `${USER_ID}/${PROJECT_ID}/original.jpg`,
    thumbnail_path: null,
    image_width: 10,
    image_height: 10,
    regions: { schemaVersion: SCHEMA_VERSION, items: [] },
    perspective: { schemaVersion: SCHEMA_VERSION, corners: null, skipped: false },
    scale: { schemaVersion: SCHEMA_VERSION, reference: null, crossCheckWidthFt: null },
    designs: {
      schemaVersion: SCHEMA_VERSION,
      items: [{ id: "d1", name: "Design 1", assignments: {}, renderPath: null }],
    },
    active_design_id: "d1",
    rate_overrides: {},
    settings: DEFAULT_SETTINGS,
    last_total: null,
    status: "draft",
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-02T00:00:00.000Z",
    ...extra,
  };
}
