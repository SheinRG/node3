"use client";

import { Loader2, ScanSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ensureSamPrepared } from "@/hooks/use-sam";
import { AiError, detectRegions, getCapabilities, urlToDataUrl, type Detection } from "@/lib/ai/client";
import { createMaskRegion } from "@/lib/editor/region-actions";
import { rasterizePolygon } from "@/lib/imaging/mask-ops";
import { segment } from "@/lib/sam/sam-client";
import { useEditorStore } from "@/stores/editor-store";
import type { BinaryMask } from "@/types/geometry";
import { AiUnavailableDialog } from "../ai-unavailable-dialog";

async function maskFor(d: Detection, samReady: boolean, width: number, height: number): Promise<BinaryMask> {
  const [x1, y1, x2, y2] = d.box;
  if (samReady) {
    try {
      const result = await segment({ points: [{ x: d.point[0], y: d.point[1], label: 1 }], box: d.box });
      return result.mask;
    } catch {
      // fall back to the box below
    }
  }
  return rasterizePolygon(
    [
      { x: x1, y: y1 },
      { x: x2, y: y1 },
      { x: x2, y: y2 },
      { x: x1, y: y2 },
    ],
    width,
    height,
  );
}

/** Optional AI auto-detect: suggestions the user accepts or rejects. Explains itself when no key is set. */
export function AutoDetectButton() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let alive = true;
    void getCapabilities().then((c) => alive && setEnabled(c.detect.enabled));
    return () => {
      alive = false;
    };
  }, []);

  const run = async () => {
    if (!enabled) {
      setInfoOpen(true);
      return;
    }
    const { image, imageUrl } = useEditorStore.getState();
    if (!image || !imageUrl) return;
    setRunning(true);
    try {
      const [detections, samReady] = await Promise.all([
        urlToDataUrl(imageUrl).then((data) => detectRegions(data, image.width, image.height)),
        ensureSamPrepared(),
      ]);
      let added = 0;
      for (const d of detections) {
        const mask = await maskFor(d, samReady, image.width, image.height);
        if (createMaskRegion(mask, d.type, "auto", true)) added++;
      }
      toast.success(added ? `${added} suggested regions. Accept or reject them below.` : "No regions were found.");
    } catch (error) {
      toast.error(error instanceof AiError ? error.message : "Auto-detect failed. Please try again.", {
        action: { label: "Retry", onClick: () => void run() },
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <>
      <Button variant="outline" className="w-full" onClick={() => void run()} disabled={running} title={enabled === false ? "Add an AI key to enable auto-detect" : undefined}>
        {running ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ScanSearch aria-hidden="true" />}
        {running ? "Detecting regions…" : "Auto-detect regions"}
      </Button>
      <AiUnavailableDialog open={infoOpen} onOpenChange={setInfoOpen} feature="detect" />
    </>
  );
}
