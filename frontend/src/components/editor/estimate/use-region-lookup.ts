"use client";

import { useMemo } from "react";
import { useEditorStore } from "@/stores/editor-store";
import type { Region } from "@/types/project";

/** Regions of the open project by id (labels for tables and formulas). */
export function useRegionLookup(): Map<string, Region> {
  const regions = useEditorStore((s) => s.regions);
  return useMemo(() => new Map(regions.map((r) => [r.id, r])), [regions]);
}
