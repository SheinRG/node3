"use client";

import { useMemo } from "react";
import { getStepAvailability, type StepAvailability } from "@/lib/editor/step-availability";
import { useEditorStore } from "@/stores/editor-store";

/** Step prerequisites, recomputed only when one of their inputs changes. */
export function useStepAvailability(): StepAvailability {
  const image = useEditorStore((s) => s.image);
  const qualityReport = useEditorStore((s) => s.qualityReport);
  const regions = useEditorStore((s) => s.regions);
  const scale = useEditorStore((s) => s.scale);
  const designs = useEditorStore((s) => s.designs);
  const activeDesignId = useEditorStore((s) => s.activeDesignId);
  return useMemo(
    () => getStepAvailability({ image, qualityReport, regions, scale, designs, activeDesignId }),
    [image, qualityReport, regions, scale, designs, activeDesignId],
  );
}
