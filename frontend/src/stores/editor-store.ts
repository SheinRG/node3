import { temporal } from "zundo";
import { create } from "zustand";
import { furthestAvailableStep, getStepAvailability } from "@/lib/editor/step-availability";
import { clampBrushSize } from "@/lib/editor/tools";
import { DEFAULT_SETTINGS, SCHEMA_VERSION } from "@/types/project";
import * as ops from "./editor-document";
import { documentFromRow } from "./editor-persistence";
import type { EditorDocument, EditorState, EditorUI, TrackedDocument } from "./editor-types";
import { createUiActions, initialUi, releaseImageUrl } from "./editor-ui";

export const HISTORY_LIMIT = 100;

const TRACKED_KEYS = [
  "regions",
  "perspective",
  "scale",
  "designs",
  "activeDesignId",
  "rateOverrides",
  "settings",
] as const satisfies readonly (keyof TrackedDocument)[];

export function trackedOf(state: TrackedDocument): TrackedDocument {
  return {
    regions: state.regions,
    perspective: state.perspective,
    scale: state.scale,
    designs: state.designs,
    activeDesignId: state.activeDesignId,
    rateOverrides: state.rateOverrides,
    settings: state.settings,
  };
}

/** Document state is immutable, so reference equality per field is enough. */
export function trackedEqual(a: Partial<TrackedDocument>, b: Partial<TrackedDocument>): boolean {
  return TRACKED_KEYS.every((key) => a[key] === b[key]);
}

export function pickDocument(state: EditorDocument): EditorDocument {
  return {
    projectId: state.projectId,
    name: state.name,
    image: state.image,
    ...trackedOf(state),
  };
}

const EMPTY_DOCUMENT: EditorDocument = {
  projectId: "",
  name: "",
  image: null,
  regions: [],
  perspective: { schemaVersion: SCHEMA_VERSION, corners: null, skipped: false },
  scale: { schemaVersion: SCHEMA_VERSION, reference: null, crossCheckWidthFt: null },
  designs: [],
  activeDesignId: "",
  rateOverrides: {},
  settings: DEFAULT_SETTINGS,
};

function newId(): string {
  return crypto.randomUUID();
}

/** Keeps selection/hover pointing at regions that still exist. */
export function prunedSelection(state: EditorState): Partial<EditorUI> {
  const ids = new Set(state.regions.map((r) => r.id));
  const selected = state.selectedRegionIds.filter((id) => ids.has(id));
  const hovered = state.hoveredRegionId && ids.has(state.hoveredRegionId) ? state.hoveredRegionId : null;
  return {
    ...(selected.length !== state.selectedRegionIds.length ? { selectedRegionIds: selected } : {}),
    ...(hovered !== state.hoveredRegionId ? { hoveredRegionId: hovered } : {}),
  };
}

export const useEditorStore = create<EditorState>()(
  temporal<EditorState, [], [], TrackedDocument>(
    (set, get) => {
      /** Runs a pure document reducer; skips the update when it returned the same doc. */
      const apply = (op: (doc: EditorDocument) => EditorDocument, ui?: (next: EditorState) => Partial<EditorUI>) => {
        const doc = pickDocument(get());
        const next = op(doc);
        if (next === doc) return;
        const merged = { ...get(), ...next };
        set({ ...next, ...(ui ? ui(merged) : {}) });
      };

      return {
        ...EMPTY_DOCUMENT,
        ...initialUi(),
        ...createUiActions(set, get),

        load: (row, { imageUrl }) => {
          const doc = documentFromRow(row);
          const step = furthestAvailableStep(getStepAvailability({ ...doc, qualityReport: null }));
          releaseImageUrl(get().imageUrl, imageUrl);
          set({
            ...doc,
            ...initialUi(),
            ownerId: row.user_id,
            updatedAt: row.updated_at,
            imageUrl,
            lastTotal: row.last_total,
            step,
          });
          clearHistory();
        },
        reset: () => {
          releaseImageUrl(get().imageUrl, null);
          set({ ...EMPTY_DOCUMENT, ...initialUi() });
          clearHistory();
        },

        setName: (name) => {
          const clean = name.replace(/\s+/g, " ").trim();
          if (clean && clean !== get().name) set({ name: clean });
        },
        setImage: (image, imageUrl, report) => {
          releaseImageUrl(get().imageUrl, imageUrl);
          set({
            ...ops.setImage(pickDocument(get()), image),
            imageUrl,
            qualityReport: report,
            selectedRegionIds: [],
            hoveredRegionId: null,
            pendingRegionRemoval: null,
            tool: "select",
            viewFitted: true,
          });
          get().fitToScreen();
          clearHistory();
        },

        addRegion: (input) => {
          const id = input.id ?? newId();
          apply((doc) => ops.addRegion(doc, ops.createRegion(doc, input, id)));
          return id;
        },
        updateRegion: (id, patch) => apply((doc) => ops.updateRegion(doc, id, patch)),
        removeRegions: (ids) =>
          apply(
            (doc) => ops.removeRegions(doc, ids),
            (next) => ({ ...prunedSelection(next), pendingRegionRemoval: null }),
          ),
        requestRemoveRegions: (ids) => {
          if (ids.length > 1) set({ pendingRegionRemoval: ids });
          else get().removeRegions(ids);
        },
        confirmRegionRemoval: () => {
          const ids = get().pendingRegionRemoval;
          if (ids) get().removeRegions(ids);
          set({ pendingRegionRemoval: null });
        },
        cancelRegionRemoval: () => set({ pendingRegionRemoval: null }),
        reorderRegion: (id, toIndex) => apply((doc) => ops.reorderRegion(doc, id, toIndex)),
        setRegionMask: (id, mask, polygon) => apply((doc) => ops.setRegionMask(doc, id, mask, polygon)),
        setRegionType: (id, type) => apply((doc) => ops.setRegionType(doc, id, type)),
        toggleRegionVisibility: (id) => apply((doc) => ops.toggleRegionVisibility(doc, id)),
        acceptSuggested: (id) => apply((doc) => ops.acceptSuggested(doc, id)),
        acceptAllSuggested: () => apply((doc) => ops.acceptSuggested(doc, null)),
        rejectSuggested: (id) => apply((doc) => ops.rejectSuggested(doc, id), prunedSelection),
        rejectAllSuggested: () => apply((doc) => ops.rejectSuggested(doc, null), prunedSelection),

        setPerspective: (patch) => apply((doc) => ops.setPerspective(doc, patch)),
        setScale: (patch) => apply((doc) => ops.setScale(doc, patch)),
        updateSettings: (patch) => apply((doc) => ops.updateSettings(doc, patch)),

        addDesign: (name) => {
          const id = newId();
          apply((doc) => ops.addDesign(doc, id, name));
          return id;
        },
        duplicateDesign: (sourceId) => {
          const id = newId();
          const before = get().designs;
          apply((doc) => ops.duplicateDesign(doc, sourceId, id));
          return get().designs === before ? null : id;
        },
        renameDesign: (id, name) => apply((doc) => ops.renameDesign(doc, id, name)),
        deleteDesign: (id) => apply((doc) => ops.deleteDesign(doc, id)),
        setActiveDesign: (id) => apply((doc) => ops.setActiveDesign(doc, id)),
        assignMaterial: (regionIds, materialId, variantId) =>
          apply((doc) => ops.assignMaterial(doc, regionIds, materialId, variantId)),
        clearAssignment: (regionIds) => apply((doc) => ops.clearAssignment(doc, regionIds)),
        setAssignmentStrength: (regionIds, strength) =>
          apply((doc) => ops.setAssignmentStrength(doc, regionIds, strength)),
        setDesignRenderPath: (designId, path) => apply((doc) => ops.setDesignRenderPath(doc, designId, path)),
        setRateOverride: (materialId, override) => apply((doc) => ops.setRateOverride(doc, materialId, override)),
        resetRates: (materialId) => apply((doc) => ops.resetRates(doc, materialId)),

        setBrushSize: (size) => set({ brushSize: clampBrushSize(size) }),
      };
    },
    { partialize: trackedOf, equality: trackedEqual, limit: HISTORY_LIMIT },
  ),
);

export function clearHistory(): void {
  useEditorStore.temporal.getState().clear();
}
