import { create } from "zustand";

/** Design-step view options (not saved): before/after compare and "hold to see original". */
interface DesignViewState {
  compare: boolean;
  /** divider position, 0..1 of the photo width */
  split: number;
  showOriginal: boolean;
  setCompare: (compare: boolean) => void;
  setSplit: (split: number) => void;
  setShowOriginal: (show: boolean) => void;
}

export const useDesignView = create<DesignViewState>()((set) => ({
  compare: false,
  split: 0.5,
  showOriginal: false,
  setCompare: (compare) => set({ compare }),
  setSplit: (split) => set({ split: Math.min(1, Math.max(0, split)) }),
  setShowOriginal: (showOriginal) => set({ showOriginal }),
}));
