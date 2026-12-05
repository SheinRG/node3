import type { RegionType } from "@/data/region-types";
import type { SaveStatus } from "@/lib/editor/autosave";
import type { EditorStep } from "@/lib/editor/steps";
import type { EditorTool } from "@/lib/editor/tools";
import type { Size, ViewTransform } from "@/lib/editor/view";
import type { QualityReport } from "@/lib/imaging/quality";
import type {
  Design,
  Perspective,
  Point,
  ProjectRow,
  ProjectSettings,
  RateOverride,
  RateOverrides,
  Region,
  RLEMask,
  Scale,
} from "@/types/project";

export interface EditorImage {
  /** storage path, `{userId}/{projectId}/original.jpg` */
  path: string;
  width: number;
  height: number;
}

/** Everything that is saved to the project row. */
export interface EditorDocument {
  projectId: string;
  name: string;
  image: EditorImage | null;
  regions: Region[];
  perspective: Perspective;
  scale: Scale;
  designs: Design[];
  activeDesignId: string;
  rateOverrides: RateOverrides;
  settings: ProjectSettings;
}

/** The undoable part of the document (name and image are not undoable). */
export type TrackedDocument = Pick<
  EditorDocument,
  "regions" | "perspective" | "scale" | "designs" | "activeDesignId" | "rateOverrides" | "settings"
>;

export type SamStatus = "idle" | "loading" | "encoding" | "ready" | "error";

export interface SamState {
  status: SamStatus;
  /** 0..1 while downloading / encoding, null when unknown */
  progress: number | null;
  backend: "webgpu" | "wasm" | null;
  message: string | null;
}

export interface EditorUI {
  /** project owner (storage folder) and server timestamp from the last load/save */
  ownerId: string;
  updatedAt: string;
  step: EditorStep;
  tool: EditorTool;
  /** Space is held: the next drag pans */
  spacePanning: boolean;
  /** a pan drag is in progress (tools should ignore pointer events) */
  isPanning: boolean;
  selectedRegionIds: string[];
  hoveredRegionId: string | null;
  /** brush / eraser diameter in image px */
  brushSize: number;
  view: ViewTransform;
  /** true until the user zooms or pans; a fitted view refits on resize */
  viewFitted: boolean;
  stageSize: Size;
  /** displayable URL of the photo (signed URL or local blob URL) */
  imageUrl: string | null;
  qualityReport: QualityReport | null;
  saveStatus: SaveStatus;
  /** grand total from the estimate UI; saved as last_total */
  lastTotal: number | null;
  sam: SamState;
  /** regions waiting for the "remove N regions?" confirmation */
  pendingRegionRemoval: string[] | null;
  shortcutsOpen: boolean;
}

export interface NewRegionInput {
  type: RegionType;
  source: Region["source"];
  mask: RLEMask;
  polygon?: Point[] | null;
  /** defaults to the next "Wall 3"-style label */
  label?: string;
  visible?: boolean;
  suggested?: boolean;
  pillarSides?: number;
  railingHeightFt?: number;
  /** defaults to a random UUID */
  id?: string;
}

export type RegionPatch = Partial<Omit<Region, "id">>;
export type PerspectivePatch = Partial<Omit<Perspective, "schemaVersion">>;
export type ScalePatch = Partial<Omit<Scale, "schemaVersion">>;
export type SettingsPatch = Partial<Omit<ProjectSettings, "schemaVersion">>;

export interface LoadOptions {
  imageUrl: string | null;
}

export interface EditorActions {
  load: (row: ProjectRow, options: LoadOptions) => void;
  reset: () => void;

  // document
  setName: (name: string) => void;
  /** new photo: clears regions, perspective, scale, assignments and history */
  setImage: (image: EditorImage, imageUrl: string, report: QualityReport | null) => void;
  addRegion: (input: NewRegionInput) => string;
  updateRegion: (id: string, patch: RegionPatch) => void;
  removeRegions: (ids: string[]) => void;
  /** removes directly, or asks for confirmation when more than one region */
  requestRemoveRegions: (ids: string[]) => void;
  confirmRegionRemoval: () => void;
  cancelRegionRemoval: () => void;
  reorderRegion: (id: string, toIndex: number) => void;
  /** replaces the mask; the polygon is dropped unless given (the mask is the truth) */
  setRegionMask: (id: string, mask: RLEMask, polygon?: Point[] | null) => void;
  setRegionType: (id: string, type: RegionType) => void;
  toggleRegionVisibility: (id: string) => void;
  acceptSuggested: (id: string) => void;
  acceptAllSuggested: () => void;
  rejectSuggested: (id: string) => void;
  rejectAllSuggested: () => void;
  setPerspective: (patch: PerspectivePatch) => void;
  setScale: (patch: ScalePatch) => void;
  /** returns the new design id; it becomes active */
  addDesign: (name?: string) => string;
  duplicateDesign: (id: string) => string | null;
  renameDesign: (id: string, name: string) => void;
  deleteDesign: (id: string) => void;
  setActiveDesign: (id: string) => void;
  /** assigns in the active design */
  assignMaterial: (regionIds: string[], materialId: string, variantId: string | null) => void;
  clearAssignment: (regionIds: string[]) => void;
  setAssignmentStrength: (regionIds: string[], strength: number) => void;
  setDesignRenderPath: (designId: string, path: string | null) => void;
  /** null removes the override */
  setRateOverride: (materialId: string, override: RateOverride | null) => void;
  /** one material, or all when omitted */
  resetRates: (materialId?: string) => void;
  updateSettings: (patch: SettingsPatch) => void;

  // ui
  /** ignored (returns false) when the step is locked */
  setStep: (step: EditorStep) => boolean;
  setTool: (tool: EditorTool) => void;
  setSpacePanning: (value: boolean) => void;
  setIsPanning: (value: boolean) => void;
  setSelectedRegionIds: (ids: string[]) => void;
  /** additive = Shift-click: toggles the region in the selection */
  selectRegion: (id: string | null, additive?: boolean) => void;
  setHoveredRegion: (id: string | null) => void;
  setBrushSize: (size: number) => void;
  setStageSize: (size: Size) => void;
  setView: (view: ViewTransform) => void;
  /** factor > 1 zooms in; anchor is a stage (screen) point, default the stage center */
  zoomBy: (factor: number, anchor?: Point) => void;
  fitToScreen: () => void;
  setImageUrl: (url: string | null) => void;
  setQualityReport: (report: QualityReport | null) => void;
  setSaveStatus: (status: SaveStatus) => void;
  markSaved: (updatedAt: string) => void;
  setLastTotal: (total: number | null) => void;
  setSam: (patch: Partial<SamState>) => void;
  setShortcutsOpen: (open: boolean) => void;
}

export type EditorState = EditorDocument & EditorUI & EditorActions;
