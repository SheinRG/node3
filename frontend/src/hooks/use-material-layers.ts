"use client";

import { useEffect, useMemo, useState } from "react";
import { getMaterial, getVariant } from "@/data/materials";
import { isOpeningType } from "@/data/region-types";
import { useCalibration } from "@/hooks/use-calibration";
import { getDecodedMask } from "@/lib/editor/mask-cache";
import type { PixelRect } from "@/lib/imaging/mask-core";
import { unionAll } from "@/lib/imaging/mask-ops";
import { renderRegionLayerInWorker } from "@/lib/imaging/worker-client";
import { loadPixels } from "@/lib/editor/photo-pixels";
import { useEditorStore } from "@/stores/editor-store";
import type { PixelBuffer } from "@/types/geometry";
import type { Design, Region, RLEMask } from "@/types/project";

export interface MaterialLayerEntry {
  regionId: string;
  /** cropped to `bounds` */
  canvas: HTMLCanvasElement;
  bounds: PixelRect;
  strength: number;
  key: string;
}

interface Job {
  region: Region;
  key: string;
  textureId: NonNullable<ReturnType<typeof getMaterial>>["textureId"];
  colorHex: string;
  strength: number;
}

/** Rendered layers per mask object, then per render key (texture, color, calibration, photo). */
const layerCache = new WeakMap<RLEMask, Map<string, { canvas: HTMLCanvasElement; bounds: PixelRect } | null>>();

function cropToCanvas(layer: PixelBuffer, b: PixelRect): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = b.width;
  canvas.height = b.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const data = ctx.createImageData(b.width, b.height);
  for (let y = 0; y < b.height; y++) {
    const from = ((b.y + y) * layer.width + b.x) * 4;
    data.data.set(layer.data.subarray(from, from + b.width * 4), y * b.width * 4);
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

export function designJobs(design: Design | undefined, regions: Region[], calKey: string): Job[] {
  if (!design) return [];
  const jobs: Job[] = [];
  for (const region of regions) {
    const a = design.assignments[region.id];
    if (!a || !region.visible || region.suggested) continue;
    const material = getMaterial(a.materialId);
    if (!material) continue;
    const variant = getVariant(material, a.variantId) ?? material.variants[0];
    const colorHex = variant?.color ?? "#cccccc";
    jobs.push({ region, textureId: material.textureId, colorHex, strength: a.strength, key: `${material.textureId}|${colorHex}|${calKey}` });
  }
  return jobs;
}

/** Instant material preview layers for a design (default: the active one), rendered in the imaging worker. */
export function useMaterialLayers(designId?: string): { layers: MaterialLayerEntry[]; pending: boolean } {
  const regions = useEditorStore((s) => s.regions);
  const design = useEditorStore((s) => s.designs.find((d) => d.id === (designId ?? s.activeDesignId)));
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const calibration = useCalibration();
  const [version, setVersion] = useState(0);

  const H = calibration?.perspectiveApplied ? calibration.H : null;
  const pxPerFt = calibration?.ftPerPx ? 1 / calibration.ftPerPx : null;
  const openings = useMemo(
    () => regions.filter((r) => isOpeningType(r.type) && r.visible && !r.suggested),
    [regions],
  );
  // Openings are cut out of every layer, so they are part of the render key.
  const openingKey = openings.map((r) => r.id + r.mask.counts.length).join(",");
  const calKey = `${H ? H.map((v) => v.toFixed(5)).join(",") : "id"}|${pxPerFt?.toFixed(3) ?? "auto"}|${imageUrl ?? ""}|${openingKey}`;
  const jobs = useMemo(() => designJobs(design, regions, calKey), [design, regions, calKey]);

  // Render one missing layer per pass; finishing it bumps `version`, which picks the next one.
  const next = jobs.find((j) => !layerCache.get(j.region.mask)?.has(j.key)) ?? null;
  const nextId = next ? `${next.region.id}|${next.key}|${version}` : null;

  useEffect(() => {
    if (!next || !imageUrl) return;
    let cancelled = false;
    void (async () => {
      let entry: { canvas: HTMLCanvasElement; bounds: PixelRect } | null = null;
      try {
        const base = await loadPixels(imageUrl);
        const exclude = unionAll(openings.map((r) => getDecodedMask(r.mask)));
        const result = await renderRegionLayerInWorker({
          base,
          mask: getDecodedMask(next.region.mask),
          exclude,
          textureId: next.textureId,
          colorHex: next.colorHex,
          strength: 1,
          H,
          rectPxPerFt: pxPerFt,
        });
        if (result.bounds) entry = { canvas: cropToCanvas(result.layer, result.bounds), bounds: result.bounds };
      } catch {
        entry = null;
      }
      let byKey = layerCache.get(next.region.mask);
      if (!byKey) layerCache.set(next.region.mask, (byKey = new Map()));
      byKey.set(next.key, entry);
      if (!cancelled) setVersion((v) => v + 1);
    })();
    return () => {
      cancelled = true;
    };
    // nextId captures everything that identifies the job
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextId]);

  const layers: MaterialLayerEntry[] = [];
  for (const job of jobs) {
    const entry = layerCache.get(job.region.mask)?.get(job.key);
    if (entry) layers.push({ regionId: job.region.id, canvas: entry.canvas, bounds: entry.bounds, strength: job.strength, key: `${job.region.id}|${job.key}` });
  }
  return { layers, pending: next !== null };
}
