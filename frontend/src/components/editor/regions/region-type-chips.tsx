"use client";

import { REGION_TYPE_META, REGION_TYPES, type RegionType } from "@/data/region-types";
import { cn } from "@/lib/utils";

/** The nine region types as selectable chips with their editor colors. */
export function RegionTypeChips({
  value,
  onSelect,
  className,
}: {
  value?: RegionType;
  onSelect: (type: RegionType) => void;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label="Region type" className={cn("flex flex-wrap gap-1.5", className)}>
      {REGION_TYPES.map((type) => {
        const meta = REGION_TYPE_META[type];
        const active = value === type;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={active}
            title={meta.hint}
            onClick={() => onSelect(type)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-accent",
            )}
          >
            <span className="size-2 rounded-full" style={{ backgroundColor: meta.color }} aria-hidden="true" />
            {meta.label}
          </button>
        );
      })}
    </div>
  );
}
