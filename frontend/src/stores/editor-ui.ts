import { getStepAvailability } from "@/lib/editor/step-availability";
import { BRUSH_SIZE } from "@/lib/editor/tools";
import {
  clampScale,
  fitView,
  IDENTITY_VIEW,
  scaleLimits,
  zoomAt,
} from "@/lib/editor/view";
import type { EditorActions, EditorState, EditorUI } from "./editor-types";

type SetState = (partial: Partial<EditorState>) => void;
type GetState = () => EditorState;

export function initialUi(): EditorUI {
  return {
    ownerId: "",
    updatedAt: "",
    step: 1,
    tool: "select",
    spacePanning: false,
    isPanning: false,
    selectedRegionIds: [],
    hoveredRegionId: null,
    brushSize: BRUSH_SIZE.default,
    view: IDENTITY_VIEW,
    viewFitted: true,
    stageSize: { width: 0, height: 0 },
    imageUrl: null,
    qualityReport: null,
    saveStatus: "saved",
    lastTotal: null,
    sam: { status: "idle", progress: null, backend: null, message: null },
    pendingRegionRemoval: null,
    shortcutsOpen: false,
  };
}

/** Object URLs we created for local previews are freed once replaced. */
export function releaseImageUrl(previous: string | null, next: string | null): void {
  if (previous && previous !== next && previous.startsWith("blob:")) {
    URL.revokeObjectURL(previous);
  }
}

type UiActionKeys =
  | "setStep"
  | "setTool"
  | "setSpacePanning"
  | "setIsPanning"
  | "setSelectedRegionIds"
  | "selectRegion"
  | "setHoveredRegion"
  | "setStageSize"
  | "setView"
  | "zoomBy"
  | "fitToScreen"
  | "setImageUrl"
  | "setQualityReport"
  | "setSaveStatus"
  | "markSaved"
  | "setLastTotal"
  | "setSam"
  | "setShortcutsOpen";

export function createUiActions(set: SetState, get: GetState): Pick<EditorActions, UiActionKeys> {
  return {
    setStep: (step) => {
      const state = get();
      if (state.step === step) return true;
      if (!getStepAvailability(state)[step].available) return false;
      set({ step, tool: "select", hoveredRegionId: null, pendingRegionRemoval: null });
      return true;
    },
    setTool: (tool) => {
      if (get().tool !== tool) set({ tool });
    },
    setSpacePanning: (value) => {
      if (get().spacePanning !== value) set({ spacePanning: value });
    },
    setIsPanning: (value) => {
      if (get().isPanning !== value) set({ isPanning: value });
    },
    setSelectedRegionIds: (ids) => set({ selectedRegionIds: [...new Set(ids)] }),
    selectRegion: (id, additive = false) => {
      const current = get().selectedRegionIds;
      if (id === null) {
        if (!additive && current.length > 0) set({ selectedRegionIds: [] });
        return;
      }
      if (!additive) {
        set({ selectedRegionIds: [id] });
        return;
      }
      set({
        selectedRegionIds: current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
      });
    },
    setHoveredRegion: (id) => {
      if (get().hoveredRegionId !== id) set({ hoveredRegionId: id });
    },
    setStageSize: (size) => {
      const { stageSize, viewFitted, image } = get();
      if (stageSize.width === size.width && stageSize.height === size.height) return;
      set({
        stageSize: size,
        ...(viewFitted && image ? { view: fitView(size, image) } : {}),
      });
    },
    setView: (view) => set({ view, viewFitted: false }),
    zoomBy: (factor, anchor) => {
      const { view, stageSize, image } = get();
      if (!image || stageSize.width === 0) return;
      const scale = clampScale(view.scale * factor, scaleLimits(stageSize, image));
      if (scale === view.scale) return;
      const point = anchor ?? { x: stageSize.width / 2, y: stageSize.height / 2 };
      set({ view: zoomAt(view, scale, point), viewFitted: false });
    },
    fitToScreen: () => {
      const { stageSize, image } = get();
      if (!image || stageSize.width === 0) {
        set({ viewFitted: true });
        return;
      }
      set({ view: fitView(stageSize, image), viewFitted: true });
    },
    setImageUrl: (url) => {
      releaseImageUrl(get().imageUrl, url);
      set({ imageUrl: url });
    },
    setQualityReport: (report) => set({ qualityReport: report }),
    setSaveStatus: (status) => {
      if (get().saveStatus !== status) set({ saveStatus: status });
    },
    markSaved: (updatedAt) => set({ updatedAt }),
    setLastTotal: (total) => {
      const value = total !== null && Number.isFinite(total) ? total : null;
      if (get().lastTotal !== value) set({ lastTotal: value });
    },
    setSam: (patch) => set({ sam: { ...get().sam, ...patch } }),
    setShortcutsOpen: (open) => set({ shortcutsOpen: open }),
  };
}
