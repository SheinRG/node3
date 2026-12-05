"use client";

import { Info } from "lucide-react";
import { motion } from "motion/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatRate } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import type { Material } from "@/types/material";
import { MaterialSwatch } from "./material-swatch";

const DURABILITY_TONE = { High: "bg-sage-soft text-sage", Medium: "bg-[#fbf1dc] text-[#8a5a00]", Low: "bg-muted text-muted-foreground" } as const;

/** Catalog card: swatch, name, rate, durability / maintenance, "Why this material?". */
export function MaterialCard({
  material,
  active,
  disabledReason,
  onApply,
}: {
  material: Material;
  active: boolean;
  disabledReason: string | null;
  onApply: () => void;
}) {
  const unit = material.materialRateUnit === "litre" ? "L" : material.materialRateUnit;
  return (
    <motion.li layout transition={{ type: "spring", stiffness: 300, damping: 30 }} className="relative">
      {active && (
        <motion.span layoutId="material-active-ring" className="pointer-events-none absolute -inset-0.5 rounded-[14px] ring-2 ring-primary" transition={{ type: "spring", stiffness: 300, damping: 30 }} />
      )}
      <div
        className={cn(
          "flex gap-3 rounded-xl border bg-card p-2.5 transition-colors",
          disabledReason ? "opacity-55" : "hover:border-foreground/20",
        )}
      >
        <button
          type="button"
          onClick={onApply}
          aria-disabled={disabledReason !== null}
          title={disabledReason ?? `Apply ${material.name}`}
          className="flex min-w-0 flex-1 gap-3 text-left outline-none focus-visible:rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <MaterialSwatch textureId={material.textureId} color={material.variants[0]?.color ?? "#ccc"} size={52} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{material.name}</span>
            <span className="tabular block text-xs text-muted-foreground">{formatRate(material.materialRate, unit)} + labour</span>
            <span className="mt-1.5 flex flex-wrap gap-1">
              <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-medium", DURABILITY_TONE[material.durability])}>
                {material.durability} durability
              </span>
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{material.lifespanYears} yrs</span>
            </span>
          </span>
        </button>
        <Popover>
          <PopoverTrigger aria-label={`Why ${material.name}?`} className="self-start rounded-md p-1 text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
            <Info className="size-4" aria-hidden="true" />
          </PopoverTrigger>
          <PopoverContent side="right" className="w-72 text-sm">
            <p className="font-medium">Why this material?</p>
            <p className="mt-1 leading-relaxed text-muted-foreground">{material.suitability}</p>
            <p className="mt-3 text-xs font-medium">Maintenance</p>
            <p className="text-xs leading-relaxed text-muted-foreground">{material.maintenance}</p>
          </PopoverContent>
        </Popover>
      </div>
    </motion.li>
  );
}
