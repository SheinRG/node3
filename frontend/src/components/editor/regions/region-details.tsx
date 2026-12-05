"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEditorStore } from "@/stores/editor-store";

/** Extra inputs for the one selected pillar (faces) or railing (height). */
export function RegionDetails() {
  const region = useEditorStore((s) =>
    s.selectedRegionIds.length === 1 ? s.regions.find((r) => r.id === s.selectedRegionIds[0]) : undefined,
  );
  const settings = useEditorStore((s) => s.settings);
  if (!region || (region.type !== "pillar" && region.type !== "railing")) return null;

  const isPillar = region.type === "pillar";
  const value = isPillar
    ? (region.pillarSides ?? settings.defaultPillarSides)
    : (region.railingHeightFt ?? settings.defaultRailingHeightFt);

  const onChange = (raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return;
    const { updateRegion } = useEditorStore.getState();
    if (isPillar) updateRegion(region.id, { pillarSides: Math.min(8, Math.max(1, Math.round(n))) });
    else updateRegion(region.id, { railingHeightFt: Math.min(10, n) });
  };

  const id = `region-detail-${region.id}`;
  return (
    <div className="rounded-xl border bg-background p-3">
      <Label htmlFor={id} className="text-xs">
        {isPillar ? `Faces to clad on "${region.label}"` : `Height of "${region.label}" (ft)`}
      </Label>
      <Input
        id={id}
        key={region.id}
        type="number"
        inputMode="decimal"
        min={isPillar ? 1 : 0.5}
        max={isPillar ? 8 : 10}
        step={isPillar ? 1 : 0.5}
        defaultValue={value}
        onBlur={(e) => onChange(e.currentTarget.value)}
        onKeyDown={(e) => e.key === "Enter" && onChange(e.currentTarget.value)}
        className="tabular mt-1.5 h-9"
      />
      <p className="mt-1.5 text-xs text-muted-foreground">
        {isPillar
          ? "Only one face is visible in the photo; its area is multiplied by this."
          : "Railings are measured in running feet; area = length × height."}
      </p>
    </div>
  );
}
