"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { getMaterial, getVariant } from "@/data/materials";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";

/** Color/variant, blend strength and clear for the selected regions' current material. */
export function AssignmentControls() {
  const selected = useEditorStore((s) => s.selectedRegionIds);
  const design = useEditorStore((s) => s.designs.find((d) => d.id === s.activeDesignId));
  const first = selected.map((id) => design?.assignments[id]).find(Boolean);
  if (!first) return null;
  const material = getMaterial(first.materialId);
  if (!material) return null;
  const ids = selected.filter((id) => design?.assignments[id]?.materialId === material.id);
  const current = getVariant(material, first.variantId);

  return (
    <div className="space-y-3 rounded-xl border bg-background p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {material.name}
          {current ? <span className="text-muted-foreground"> · {current.name}</span> : null}
        </p>
        <Button size="sm" variant="ghost" onClick={() => useEditorStore.getState().clearAssignment(selected)}>
          <X aria-hidden="true" /> Clear
        </Button>
      </div>
      {material.variants.length > 1 && (
        <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-1.5">
          {material.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={v.id === current?.id}
              aria-label={v.name}
              title={v.name}
              onClick={() => useEditorStore.getState().assignMaterial(ids, material.id, v.id)}
              className={cn(
                "size-7 rounded-full border-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                v.id === current?.id ? "border-foreground" : "border-transparent",
              )}
              style={{ backgroundColor: v.color, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.12)" }}
            />
          ))}
        </div>
      )}
      <div className="flex items-center gap-3">
        <span className="w-16 text-xs text-muted-foreground">Strength</span>
        <Slider
          aria-label="Blend strength"
          min={0.3}
          max={1}
          step={0.05}
          value={[first.strength]}
          onValueChange={([v]) => useEditorStore.getState().setAssignmentStrength(ids, v)}
        />
        <span className="tabular w-10 text-right text-xs">{Math.round(first.strength * 100)}%</span>
      </div>
    </div>
  );
}
