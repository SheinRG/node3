"use client";

import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { buildMeasurePayload, samePayload } from "@/components/editor/estimate/measure-payload";
import { MATERIALS } from "@/data/materials";
import { useCalibration } from "@/hooks/use-calibration";
import { getDecodedMask } from "@/lib/editor/mask-cache";
import {
  buildEstimate,
  measureRegions,
  type Calibration,
  type Estimate,
  type MeasurableRegion,
  type RegionMeasurement,
} from "@/lib/estimation";
import { measureRegionsInWorker } from "@/lib/imaging/worker-client";
import type { MeasurePayload } from "@/lib/imaging/worker-protocol";
import { useEditorStore } from "@/stores/editor-store";

export type MeasurementStatus = "idle" | "pending" | "ready" | "error";

export interface Measurements {
  byRegionId: Map<string, RegionMeasurement>;
  list: RegionMeasurement[];
  status: MeasurementStatus;
  /** a valid reference measurement exists (measuring is possible) */
  scaleReady: boolean;
}

export interface EstimateResult {
  /** null until the scale is set and the first measurements arrived */
  estimate: Estimate | null;
  measurements: Measurements;
  calibration: Calibration | null;
}

const DEBOUNCE_MS = 150;

interface MeasureState {
  list: RegionMeasurement[];
  byRegionId: Map<string, RegionMeasurement>;
  status: MeasurementStatus;
  /** a result exists for the current photo, so `list` stays usable while pending */
  hasResult: boolean;
}

const IDLE: MeasureState = { list: [], byRegionId: new Map(), status: "idle", hasResult: false };

/**
 * One shared measurement job for the whole editor: every hook instance asks
 * for the same inputs, so identical payloads are deduplicated and the worker
 * runs once per real change (debounced; stale answers are dropped).
 */
const useMeasureStore = create<MeasureState>(() => IDLE);

let scheduled: MeasurePayload | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;

function publish(list: RegionMeasurement[]): void {
  const byRegionId = new Map(list.map((m) => [m.regionId, m]));
  useMeasureStore.setState({ list, byRegionId, status: "ready", hasResult: true });
}

/** Fallback when the worker is unavailable: same maths, decoded masks from the shared cache. */
function measureOnMainThread(payload: MeasurePayload): RegionMeasurement[] {
  const { width, height } = payload.imageSize;
  const regions = payload.regions.flatMap((r): MeasurableRegion[] => {
    if (r.mask.width !== width || r.mask.height !== height) return [];
    try {
      return [{ ...r, mask: getDecodedMask(r.mask) }];
    } catch {
      return [];
    }
  });
  return measureRegions({ ...payload, regions });
}

async function run(payload: MeasurePayload, gen: number): Promise<void> {
  let list: RegionMeasurement[];
  try {
    list = await measureRegionsInWorker(payload);
  } catch {
    try {
      list = measureOnMainThread(payload);
    } catch {
      if (gen === generation) useMeasureStore.setState({ status: "error" });
      return;
    }
  }
  if (gen === generation) publish(list);
}

function schedule(payload: MeasurePayload | null, force = false): void {
  if (!force && samePayload(payload, scheduled)) return;
  const sizeChanged =
    !payload ||
    !scheduled ||
    payload.imageSize.width !== scheduled.imageSize.width ||
    payload.imageSize.height !== scheduled.imageSize.height;
  scheduled = payload;
  clearTimeout(timer);
  const gen = ++generation;
  if (!payload) {
    useMeasureStore.setState(IDLE);
    return;
  }
  if (payload.regions.length === 0) {
    publish([]);
    return;
  }
  // A different photo: old numbers would be misleading, so drop them.
  useMeasureStore.setState(sizeChanged ? { ...IDLE, status: "pending" } : { status: "pending" });
  timer = setTimeout(() => void run(payload, gen), DEBOUNCE_MS);
}

/** Re-runs the last measurement (e.g. from an error state's retry button). */
export function retryMeasurements(): void {
  schedule(scheduled, true);
}

/** Live real-world measurements of every accepted region (computed in the imaging worker). */
export function useMeasurements(): Measurements {
  const regions = useEditorStore((s) => s.regions);
  const image = useEditorStore((s) => s.image);
  const defaultPillarSides = useEditorStore((s) => s.settings.defaultPillarSides);
  const defaultRailingHeightFt = useEditorStore((s) => s.settings.defaultRailingHeightFt);
  const calibration = useCalibration();
  const scaleReady = image !== null && calibration !== null && calibration.ftPerPx !== null;

  useEffect(() => {
    const settings = { defaultPillarSides, defaultRailingHeightFt };
    schedule(buildMeasurePayload({ regions, image, calibration, settings }));
  }, [regions, image, calibration, defaultPillarSides, defaultRailingHeightFt]);

  const state = useMeasureStore();
  return useMemo<Measurements>(() => {
    if (!scaleReady) return { byRegionId: IDLE.byRegionId, list: IDLE.list, status: "idle", scaleReady };
    // Before the first effect runs the shared job may still be idle.
    const status = state.status === "idle" ? "pending" : state.status;
    return { byRegionId: state.byRegionId, list: state.list, status, scaleReady };
  }, [state, scaleReady]);
}

/**
 * The priced estimate for the active design, rebuilt on the main thread
 * whenever measurements, assignments, rates or settings change. Also keeps
 * the store's lastTotal (saved as last_total / status) in sync.
 */
export function useEstimate(): EstimateResult {
  const measurements = useMeasurements();
  const calibration = useCalibration();
  const hasResult = useMeasureStore((s) => s.hasResult);
  const regions = useEditorStore((s) => s.regions);
  const hasImage = useEditorStore((s) => s.image !== null);
  const design = useEditorStore((s) => s.designs.find((d) => d.id === s.activeDesignId) ?? null);
  const rateOverrides = useEditorStore((s) => s.rateOverrides);
  const settings = useEditorStore((s) => s.settings);
  const setLastTotal = useEditorStore((s) => s.setLastTotal);

  const accuracyPct = calibration?.accuracyPct ?? 0;
  const ready = measurements.scaleReady && hasResult;
  const estimate = useMemo(
    () =>
      ready
        ? buildEstimate({
            regions,
            measurements: measurements.list,
            design,
            materials: MATERIALS,
            rateOverrides,
            settings,
            accuracyPct,
          })
        : null,
    [ready, regions, measurements.list, design, rateOverrides, settings, accuracyPct],
  );

  const { status, scaleReady } = measurements;
  useEffect(() => {
    if (!hasImage) return;
    if (!scaleReady) setLastTotal(null);
    else if (estimate && status === "ready") {
      setLastTotal(estimate.lines.length > 0 ? estimate.grandTotal : null);
    }
  }, [hasImage, scaleReady, status, estimate, setLastTotal]);

  return { estimate, measurements, calibration };
}
