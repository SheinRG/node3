"use client";

import { useEffect, useRef } from "react";
import { SAMPLE_PHOTOS, type SampleId } from "@/lib/editor/samples";
import { loadImageFromUrl } from "@/lib/imaging/image-load";

/**
 * `?sample=house-1` on a project without a photo: fetch the sample and run
 * it through the normal upload pipeline once, then drop the query param.
 */
export function useEditorSample(
  sample: SampleId | null,
  enabled: boolean,
  start: (file: File) => Promise<void>,
  fail: (message: string) => void,
): void {
  const started = useRef(false);

  useEffect(() => {
    if (!sample || !enabled || started.current) return;
    started.current = true;
    window.history.replaceState(null, "", window.location.pathname);
    loadImageFromUrl(SAMPLE_PHOTOS[sample], `${sample}.jpg`).then(
      (file) => start(file),
      () => fail("The sample photo isn't available right now. Upload a photo of your own house instead."),
    );
  }, [sample, enabled, start, fail]);
}
