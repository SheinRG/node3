import { create } from "zustand";
import type { RegionType } from "@/data/region-types";
import type { Point } from "@/types/project";

/**
 * Transient state of the region tools (not saved, not undoable): which type
 * new regions get, and the polygon being drawn right now.
 */
interface RegionToolState {
  newRegionType: RegionType;
  polygon: Point[];
  setNewRegionType: (type: RegionType) => void;
  addPolygonPoint: (point: Point) => void;
  undoPolygonPoint: () => void;
  clearPolygon: () => void;
}

export const useRegionTools = create<RegionToolState>()((set) => ({
  newRegionType: "wall",
  polygon: [],
  setNewRegionType: (newRegionType) => set({ newRegionType }),
  addPolygonPoint: (point) => set((s) => ({ polygon: [...s.polygon, point] })),
  undoPolygonPoint: () => set((s) => ({ polygon: s.polygon.slice(0, -1) })),
  clearPolygon: () => set({ polygon: [] }),
}));
