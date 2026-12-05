"use client";

import { Search } from "lucide-react";
import { AnimatePresence, LayoutGroup } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { MATERIAL_CATEGORIES, MATERIAL_CATEGORY_LABELS, MATERIALS, isMaterialAllowed } from "@/data/materials";
import { REGION_TYPE_META, type RegionType } from "@/data/region-types";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor-store";
import type { Material, MaterialCategory } from "@/types/material";
import { MaterialCard } from "./material-card";

function disabledReason(material: Material, types: RegionType[]): string | null {
  if (types.length === 0) return null;
  const bad = types.filter((t) => !isMaterialAllowed(material, t));
  if (bad.length === types.length) {
    const label = REGION_TYPE_META[bad[0]].label.toLowerCase();
    return `${material.name} isn't suitable for a ${label}. Try ${material.allowedRegionTypes.map((t) => REGION_TYPE_META[t].label.toLowerCase()).join(", ")}.`;
  }
  return null;
}

/** Filterable material catalog; clicking a card applies it to the selected regions. */
export function MaterialCatalog() {
  const [category, setCategory] = useState<MaterialCategory | "all">("all");
  const [query, setQuery] = useState("");
  const regions = useEditorStore((s) => s.regions);
  const selected = useEditorStore((s) => s.selectedRegionIds);
  const design = useEditorStore((s) => s.designs.find((d) => d.id === s.activeDesignId));
  const selectedRegions = regions.filter((r) => selected.includes(r.id));
  const selectedTypes = selectedRegions.map((r) => r.type);
  const activeMaterialId = selectedRegions.length > 0 ? design?.assignments[selectedRegions[0].id]?.materialId : undefined;

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MATERIALS.filter(
      (m) => (category === "all" || m.category === category) && (!q || `${m.name} ${m.description}`.toLowerCase().includes(q)),
    );
  }, [category, query]);

  const apply = (material: Material) => {
    if (selectedRegions.length === 0) {
      toast("Select a region first", { description: "Click a wall or pillar on the photo, then pick a material." });
      return;
    }
    const ok = selectedRegions.filter((r) => isMaterialAllowed(material, r.type));
    if (ok.length === 0) {
      toast.error(disabledReason(material, selectedTypes) ?? "Not suitable here.");
      return;
    }
    const current = design?.assignments[ok[0].id];
    const variantId = current?.materialId === material.id ? current.variantId : (material.variants[0]?.id ?? null);
    useEditorStore.getState().assignMaterial(ok.map((r) => r.id), material.id, variantId);
    if (ok.length < selectedRegions.length) toast(`Applied to ${ok.length} of ${selectedRegions.length} regions`, { description: "Some selected regions can't take this material." });
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search materials" aria-label="Search materials" className="h-9 pl-8" />
      </div>
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Material categories">
        {(["all", ...MATERIAL_CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={category === c}
            onClick={() => setCategory(c)}
            className={cn(
              "h-7 rounded-full border px-2.5 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              category === c ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-accent",
            )}
          >
            {c === "all" ? "All" : MATERIAL_CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <LayoutGroup>
        <ul className="grid gap-2">
          <AnimatePresence initial={false}>
            {items.map((m) => (
              <MaterialCard key={m.id} material={m} active={m.id === activeMaterialId} disabledReason={disabledReason(m, selectedTypes)} onApply={() => apply(m)} />
            ))}
          </AnimatePresence>
        </ul>
      </LayoutGroup>
      {items.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No materials match “{query}”.</p>}
    </div>
  );
}
