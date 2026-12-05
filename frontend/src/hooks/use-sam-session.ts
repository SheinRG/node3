"use client";

import { create } from "zustand";
import { maskPixelCount } from "@/lib/imaging/mask-ops";
import { SAM_DECODE_DEBOUNCE_MS } from "@/lib/sam/config";
import { isSamCancelled, SamError, type SamPoint } from "@/lib/sam/protocol";
import { segment } from "@/lib/sam/sam-client";
import type { BinaryMask } from "@/types/geometry";
import type { Point } from "@/types/project";
import { invalidateSam, samErrorMessage } from "./use-sam";

/**
 * The in-progress click-to-segment selection, shared by the canvas layer
 * (clicks, preview) and the panel (undo, clear, confirm). Decoding is
 * debounced and only the newest response is kept.
 */

export type SamClickMode = "include" | "exclude";

export interface SamPreview {
  mask: BinaryMask;
  contours: Point[][];
  score: number;
  area: number;
}

interface SamSessionState {
  points: SamPoint[];
  /** touch / pen users pick include vs exclude here (mouse: Shift or right-click) */
  mode: SamClickMode;
  preview: SamPreview | null;
  decoding: boolean;
  error: string | null;
  addPoint: (point: Point, label: 0 | 1) => void;
  undoPoint: () => void;
  clear: () => void;
  setMode: (mode: SamClickMode) => void;
}

const STALE_CODES = new Set(["image_not_ready", "not_loaded", "worker_crashed"]);

let seq = 0;
let timer: ReturnType<typeof setTimeout> | null = null;

export const useSamSession = create<SamSessionState>()((set, get) => {
  const decode = (points: SamPoint[]) => {
    const mine = ++seq;
    if (timer) clearTimeout(timer);
    timer = null;
    if (!points.some((p) => p.label === 1)) {
      set({ preview: null, decoding: false, error: null });
      return;
    }
    set({ decoding: true, error: null });
    timer = setTimeout(async () => {
      timer = null;
      try {
        const result = await segment({ points }, { contours: true });
        if (mine !== seq) return;
        const area = maskPixelCount(result.mask);
        set({ preview: { ...result, area }, decoding: false });
      } catch (error) {
        if (mine !== seq || isSamCancelled(error)) return;
        if (error instanceof SamError && STALE_CODES.has(error.code)) invalidateSam();
        set({ decoding: false, error: samErrorMessage(error) });
      }
    }, SAM_DECODE_DEBOUNCE_MS);
  };

  const setPoints = (points: SamPoint[]) => {
    set({ points });
    decode(points);
  };

  return {
    points: [],
    mode: "include",
    preview: null,
    decoding: false,
    error: null,
    addPoint: (point, label) => setPoints([...get().points, { x: point.x, y: point.y, label }]),
    undoPoint: () => {
      const { points } = get();
      if (points.length > 0) setPoints(points.slice(0, -1));
    },
    clear: () => {
      seq++;
      if (timer) clearTimeout(timer);
      timer = null;
      set({ points: [], preview: null, decoding: false, error: null });
    },
    setMode: (mode) => set({ mode }),
  };
});
