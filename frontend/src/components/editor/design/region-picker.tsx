"use client";

import { getMaterial, getVariant } from "@/data/materials";
import { REGION_TYPE_META, isOpeningType } from "@/data/region-types";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

/** Regions that can take a material, with what they currently have. Shift-click to multi-select. */
export function RegionPicker() {
  const regions = useEditorStore((s) => s.regions);
  const selected = useEditorStore((s) => s.selectedRegionIds);
  const design = useEditorStore((s) => s.designs.find((d) => d.id === s.activeDesignId));
  const editable = regions.filter((r) => !r.suggested && !isOpeningType(r.type));

  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">Select regions on the photo or here. Shift+click for several.</p>
      <ul className="flex flex-wrap gap-1.5">
        {editable.map((r) => {
          const a = design?.assignments[r.id];
          const material = a ? getMaterial(a.materialId) : undefined;
          const variant = material && a ? getVariant(material, a.variantId) : undefined;
          const isSelected = selected.includes(r.id);
          return (
            <li key={r.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={(e) => useEditorStore.getState().selectRegion(r.id, e.shiftKey)}
                onMouseEnter={() => useEditorStore.getState().setHoveredRegion(r.id)}
                onMouseLeave={() => useEditorStore.getState().setHoveredRegion(null)}
                title={material ? `${material.name}${variant ? ` · ${variant.name}` : ""}` : "No material yet"}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isSelected ? "border-primary bg-terracotta-soft" : "bg-card hover:bg-accent",
                )}
              >
                <span
                  className="size-3 rounded-[4px] border border-black/10"
                  style={{ backgroundColor: variant?.color ?? REGION_TYPE_META[r.type].color, opacity: material ? 1 : 0.5 }}
                  aria-hidden="true"
                />
                {r.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
