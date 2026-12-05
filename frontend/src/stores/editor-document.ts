import type { RegionType } from "@/data/region-types";
import { nextRegionLabel } from "@/lib/editor/region-labels";
import type { Assignment, Design, Point, RateOverride, Region, RLEMask } from "@/types/project";
import type {
  EditorDocument,
  EditorImage,
  NewRegionInput,
  PerspectivePatch,
  RegionPatch,
  ScalePatch,
  SettingsPatch,
} from "./editor-types";

/**
 * Pure document reducers. Each returns a new document, or the same object
 * when nothing changes (so no undo step and no autosave is triggered).
 */

export const DEFAULT_ASSIGNMENT_STRENGTH = 0.85;

type Doc = EditorDocument;

function mapDesigns(doc: Doc, fn: (design: Design) => Design): Design[] {
  return doc.designs.map(fn);
}

function withoutKeys<T>(record: Record<string, T>, keys: ReadonlySet<string>): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(record)) if (!keys.has(key)) out[key] = value;
  return out;
}

/** True when applying `patch` to `target` would change nothing (shallow). */
function isNoop<T extends object>(target: T, patch: Partial<T>): boolean {
  return (Object.keys(patch) as (keyof T)[]).every((key) => Object.is(target[key], patch[key]));
}

function updateActiveDesign(doc: Doc, fn: (design: Design) => Design): Doc {
  const index = doc.designs.findIndex((d) => d.id === doc.activeDesignId);
  if (index < 0) return doc;
  const next = fn(doc.designs[index]);
  if (next === doc.designs[index]) return doc;
  const designs = doc.designs.slice();
  designs[index] = next;
  return { ...doc, designs };
}

// ---------- image ----------

export function setImage(doc: Doc, image: EditorImage): Doc {
  return {
    ...doc,
    image,
    regions: [],
    perspective: { ...doc.perspective, corners: null, skipped: false },
    scale: { ...doc.scale, reference: null, crossCheckWidthFt: null },
    designs: mapDesigns(doc, (d) => ({ ...d, assignments: {}, renderPath: null })),
  };
}

// ---------- regions ----------

export function createRegion(doc: Doc, input: NewRegionInput, id: string): Region {
  return {
    id,
    type: input.type,
    label: input.label?.trim() || nextRegionLabel(input.type, doc.regions),
    source: input.source,
    polygon: input.polygon ?? null,
    mask: input.mask,
    visible: input.visible ?? true,
    suggested: input.suggested ?? false,
    ...(input.pillarSides !== undefined ? { pillarSides: input.pillarSides } : {}),
    ...(input.railingHeightFt !== undefined ? { railingHeightFt: input.railingHeightFt } : {}),
  };
}

export function addRegion(doc: Doc, region: Region): Doc {
  if (doc.regions.some((r) => r.id === region.id)) return doc;
  return { ...doc, regions: [...doc.regions, region] };
}

export function updateRegion(doc: Doc, id: string, patch: RegionPatch): Doc {
  const index = doc.regions.findIndex((r) => r.id === id);
  if (index < 0 || isNoop(doc.regions[index], patch)) return doc;
  const regions = doc.regions.slice();
  regions[index] = { ...regions[index], ...patch, id };
  return { ...doc, regions };
}

/** Removes regions and their material assignments in every design. */
export function removeRegions(doc: Doc, ids: readonly string[]): Doc {
  const remove = new Set(ids);
  if (!doc.regions.some((r) => remove.has(r.id))) return doc;
  return {
    ...doc,
    regions: doc.regions.filter((r) => !remove.has(r.id)),
    designs: mapDesigns(doc, (d) =>
      Object.keys(d.assignments).some((k) => remove.has(k))
        ? { ...d, assignments: withoutKeys(d.assignments, remove) }
        : d,
    ),
  };
}

export function reorderRegion(doc: Doc, id: string, toIndex: number): Doc {
  const from = doc.regions.findIndex((r) => r.id === id);
  if (from < 0) return doc;
  const to = Math.max(0, Math.min(doc.regions.length - 1, Math.round(toIndex)));
  if (from === to) return doc;
  const regions = doc.regions.slice();
  const [moved] = regions.splice(from, 1);
  regions.splice(to, 0, moved);
  return { ...doc, regions };
}

export function setRegionMask(doc: Doc, id: string, mask: RLEMask, polygon: Point[] | null = null): Doc {
  return updateRegion(doc, id, { mask, polygon });
}

/** Changes the type and relabels ("Wall 2" -> "Window 3"). */
export function setRegionType(doc: Doc, id: string, type: RegionType): Doc {
  const region = doc.regions.find((r) => r.id === id);
  if (!region || region.type === type) return doc;
  const others = doc.regions.filter((r) => r.id !== id);
  return updateRegion(doc, id, { type, label: nextRegionLabel(type, others) });
}

export function toggleRegionVisibility(doc: Doc, id: string): Doc {
  const region = doc.regions.find((r) => r.id === id);
  return region ? updateRegion(doc, id, { visible: !region.visible }) : doc;
}

/** Accepts one suggested region, or all of them when `id` is null. */
export function acceptSuggested(doc: Doc, id: string | null): Doc {
  const matches = (r: Region) => r.suggested && (id === null || r.id === id);
  if (!doc.regions.some(matches)) return doc;
  return { ...doc, regions: doc.regions.map((r) => (matches(r) ? { ...r, suggested: false } : r)) };
}

/** Rejects (removes) one suggested region, or all of them when `id` is null. */
export function rejectSuggested(doc: Doc, id: string | null): Doc {
  const ids = doc.regions.filter((r) => r.suggested && (id === null || r.id === id)).map((r) => r.id);
  return removeRegions(doc, ids);
}

// ---------- perspective / scale / settings ----------

export function setPerspective(doc: Doc, patch: PerspectivePatch): Doc {
  if (isNoop(doc.perspective, patch)) return doc;
  return { ...doc, perspective: { ...doc.perspective, ...patch } };
}

export function setScale(doc: Doc, patch: ScalePatch): Doc {
  if (isNoop(doc.scale, patch)) return doc;
  return { ...doc, scale: { ...doc.scale, ...patch } };
}

export function updateSettings(doc: Doc, patch: SettingsPatch): Doc {
  if (isNoop(doc.settings, patch)) return doc;
  return { ...doc, settings: { ...doc.settings, ...patch } };
}

// ---------- designs ----------

export function nextDesignName(designs: readonly Design[]): string {
  let highest = 0;
  for (const d of designs) {
    const match = /^Design (\d+)$/.exec(d.name);
    if (match) highest = Math.max(highest, Number(match[1]));
  }
  return `Design ${Math.max(highest, designs.length) + 1}`;
}

export function addDesign(doc: Doc, id: string, name?: string): Doc {
  const design: Design = {
    id,
    name: name?.trim() || nextDesignName(doc.designs),
    assignments: {},
    renderPath: null,
  };
  return { ...doc, designs: [...doc.designs, design], activeDesignId: id };
}

export function duplicateDesign(doc: Doc, sourceId: string, id: string): Doc {
  const index = doc.designs.findIndex((d) => d.id === sourceId);
  if (index < 0) return doc;
  const source = doc.designs[index];
  const copy: Design = {
    id,
    name: `${source.name} copy`.slice(0, 60),
    assignments: { ...source.assignments },
    renderPath: null,
  };
  const designs = doc.designs.slice();
  designs.splice(index + 1, 0, copy);
  return { ...doc, designs, activeDesignId: id };
}

export function renameDesign(doc: Doc, id: string, name: string): Doc {
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 60);
  const design = doc.designs.find((d) => d.id === id);
  if (!clean || !design || design.name === clean) return doc;
  return { ...doc, designs: mapDesigns(doc, (d) => (d.id === id ? { ...d, name: clean } : d)) };
}

/** Never deletes the last design; activates a neighbour when the active one goes. */
export function deleteDesign(doc: Doc, id: string): Doc {
  const index = doc.designs.findIndex((d) => d.id === id);
  if (index < 0 || doc.designs.length <= 1) return doc;
  const designs = doc.designs.filter((d) => d.id !== id);
  const activeDesignId =
    doc.activeDesignId === id ? designs[Math.min(index, designs.length - 1)].id : doc.activeDesignId;
  return { ...doc, designs, activeDesignId };
}

export function setActiveDesign(doc: Doc, id: string): Doc {
  if (doc.activeDesignId === id || !doc.designs.some((d) => d.id === id)) return doc;
  return { ...doc, activeDesignId: id };
}

export function setDesignRenderPath(doc: Doc, designId: string, path: string | null): Doc {
  const design = doc.designs.find((d) => d.id === designId);
  if (!design || design.renderPath === path) return doc;
  return { ...doc, designs: mapDesigns(doc, (d) => (d.id === designId ? { ...d, renderPath: path } : d)) };
}

export function assignMaterial(
  doc: Doc,
  regionIds: readonly string[],
  materialId: string,
  variantId: string | null,
): Doc {
  const known = regionIds.filter((id) => doc.regions.some((r) => r.id === id));
  if (known.length === 0) return doc;
  return updateActiveDesign(doc, (design) => {
    const assignments = { ...design.assignments };
    for (const id of known) {
      const strength = assignments[id]?.strength ?? DEFAULT_ASSIGNMENT_STRENGTH;
      assignments[id] = { materialId, variantId, strength } satisfies Assignment;
    }
    return { ...design, assignments };
  });
}

export function clearAssignment(doc: Doc, regionIds: readonly string[]): Doc {
  const remove = new Set(regionIds);
  return updateActiveDesign(doc, (design) =>
    Object.keys(design.assignments).some((k) => remove.has(k))
      ? { ...design, assignments: withoutKeys(design.assignments, remove) }
      : design,
  );
}

export function setAssignmentStrength(doc: Doc, regionIds: readonly string[], strength: number): Doc {
  const value = Math.min(1, Math.max(0, Number.isFinite(strength) ? strength : DEFAULT_ASSIGNMENT_STRENGTH));
  return updateActiveDesign(doc, (design) => {
    const assignments = { ...design.assignments };
    let changed = false;
    for (const id of regionIds) {
      const current = assignments[id];
      if (current && current.strength !== value) {
        assignments[id] = { ...current, strength: value };
        changed = true;
      }
    }
    return changed ? { ...design, assignments } : design;
  });
}

// ---------- rates ----------

export function setRateOverride(doc: Doc, materialId: string, override: RateOverride | null): Doc {
  if (override === null) return resetRates(doc, materialId);
  const current = doc.rateOverrides[materialId];
  if (current && isNoop(current, override)) return doc;
  const merged: RateOverride = { ...current, ...override };
  return { ...doc, rateOverrides: { ...doc.rateOverrides, [materialId]: merged } };
}

export function resetRates(doc: Doc, materialId?: string): Doc {
  if (materialId === undefined) {
    return Object.keys(doc.rateOverrides).length === 0 ? doc : { ...doc, rateOverrides: {} };
  }
  if (!(materialId in doc.rateOverrides)) return doc;
  return { ...doc, rateOverrides: withoutKeys(doc.rateOverrides, new Set([materialId])) };
}
