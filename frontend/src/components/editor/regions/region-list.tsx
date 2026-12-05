"use client";

import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REGION_TYPE_META, REGION_TYPES } from "@/data/region-types";
import { useMeasurements } from "@/hooks/use-estimate";
import { useEditorStore } from "@/stores/editor-store";
import { RegionRow } from "./region-row";

/** Regions grouped by type, with live areas once the scale is set. */
export function RegionList() {
  const regions = useEditorStore((s) => s.regions);
  const { byRegionId } = useMeasurements();
  const suggested = regions.filter((r) => r.suggested).length;

  if (regions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-blueprint px-4 py-6 text-center">
        <p className="text-sm font-medium">No regions yet</p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Pick a type above, then click a wall with Smart select or outline it with the Polygon tool.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {suggested > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl border bg-background px-3 py-2 text-sm">
          <span>{suggested} suggested</span>
          <span className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={() => useEditorStore.getState().acceptAllSuggested()}>
              <Check aria-hidden="true" /> Accept all
            </Button>
            <Button size="sm" variant="ghost" onClick={() => useEditorStore.getState().rejectAllSuggested()}>
              <X aria-hidden="true" /> Reject all
            </Button>
          </span>
        </div>
      )}
      {REGION_TYPES.map((type) => {
        const items = regions.filter((r) => r.type === type);
        if (items.length === 0) return null;
        return (
          <section key={type} aria-label={`${REGION_TYPE_META[type].label} regions`}>
            <h3 className="mb-1 px-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              {REGION_TYPE_META[type].label}s · {items.length}
            </h3>
            <ul className="space-y-0.5">
              {items.map((region) => (
                <RegionRow key={region.id} region={region} measurement={byRegionId.get(region.id)} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
