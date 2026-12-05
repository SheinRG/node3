"use client";

import { AnimatedNumber } from "@/components/motion/animated-number";
import { MATERIAL_CATEGORY_LABELS } from "@/data/materials";
import { formatINR, type Estimate, type RegionMeasurement } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import { CATEGORY_COLORS } from "./chart-data";
import { LINE_GRID, LineRow } from "./line-row";
import { useRegionLookup } from "./use-region-lookup";

interface LineItemsProps {
  estimate: Estimate;
  measurements: Map<string, RegionMeasurement>;
}

const HEADERS = ["Item", "Quantity", "Material", "Labour", "Total"] as const;

/** Every material + variant with quantity, purchase and costs, grouped by category. */
export function LineItems({ estimate, measurements }: LineItemsProps) {
  const regions = useRegionLookup();

  return (
    <div role="table" aria-label="Cost line items" className="@container">
      <div
        role="row"
        className={cn(
          LINE_GRID,
          "sr-only px-2 pb-2 text-xs font-medium text-muted-foreground @2xl:not-sr-only @2xl:grid",
        )}
      >
        {HEADERS.map((h, i) => (
          <span key={h} role="columnheader" className={cn(i > 0 && "text-right")}>
            {h}
          </span>
        ))}
      </div>
      {estimate.categories.map((category) => (
        <div key={category.category} role="rowgroup" className="border-t py-1.5">
          <div role="row" className="flex items-center justify-between px-2 pt-1.5 pb-0.5 text-xs">
            <span role="rowheader" className="flex items-center gap-1.5 font-medium tracking-wide uppercase">
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[category.category] }}
              />
              {MATERIAL_CATEGORY_LABELS[category.category]}
            </span>
            <span role="cell" className="text-muted-foreground">
              <span className="sr-only">Subtotal </span>
              <AnimatedNumber value={category.total} format={formatINR} />
            </span>
          </div>
          {estimate.lines
            .filter((line) => line.category === category.category)
            .map((line) => (
              <LineRow key={line.key} line={line} regions={regions} measurements={measurements} />
            ))}
        </div>
      ))}
    </div>
  );
}
