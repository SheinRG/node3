import { create } from "zustand";
import type { ReferencePreset } from "@/types/project";

/** Reference length picked before the line is drawn (applied when it is). */
interface ScaleToolState {
  lengthFt: number;
  preset: ReferencePreset;
  setPending: (lengthFt: number, preset: ReferencePreset) => void;
}

export const useScaleTools = create<ScaleToolState>()((set) => ({
  lengthFt: 7,
  preset: "door_7ft",
  setPending: (lengthFt, preset) => set({ lengthFt, preset }),
}));
