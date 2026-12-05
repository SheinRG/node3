"use client";

import { AnimatedNumber } from "@/components/motion/animated-number";
import { getMaterial, getVariant } from "@/data/materials";
import { formatINR, type EstimateLine, type RegionMeasurement } from "@/lib/estimation";
import type { Region } from "@/types/project";
import { ChangeFlash } from "./change-flash";
import { CATEGORY_COLORS } from "./chart-data";
import { measureBreakdown } from "./estimate-math";
import { MathPopover, type MathLine } from "./math-popover";

/** Shared grid: a card on narrow panels, a 5-column table row from @2xl. */
export const LINE_GRID =
  "grid grid-cols-3 gap-x-3 gap-y-1.5 @2xl:grid-cols-[minmax(0,1fr)_11rem_7rem_7rem_7.5rem] @2xl:items-center";

interface LineRowProps {
  line: EstimateLine;
  regions: Map<string, Region>;
  measurements: Map<string, RegionMeasurement>;
}

function quantityLines(line: EstimateLine, props: LineRowProps): MathLine[] {
  const { formulas } = line.quantity;
  const labelOf = (id: string) => props.regions.get(id)?.label ?? "Region";
  const lines: MathLine[] = [
    { label: "Measured", formula: measureBreakdown(line, labelOf, (id) => props.measurements.get(id)) },
  ];
  if (formulas.measure) lines.push({ label: "Similar sides", formula: formulas.measure });
  lines.push({ label: "Quantity", formula: formulas.quantity });
  if (formulas.primer) lines.push({ label: "Primer", formula: formulas.primer });
  return lines;
}

function rateNote(edited: boolean): string {
  return edited ? "Uses your edited rate." : "Sample rate. Edit it in the Rates tab to match your local quotes.";
}

function CellLabel({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="block text-[11px] text-muted-foreground @2xl:hidden">
      {children}
    </span>
  );
}

export function LineRow(props: LineRowProps) {
  const { line } = props;
  const material = getMaterial(line.materialId);
  const swatch = (material && getVariant(material, line.variantId)?.color) ?? CATEGORY_COLORS[line.category];
  const regionCount = line.regionIds.length;
  const title = line.variantName ? `${line.materialName}, ${line.variantName}` : line.materialName;
  const { formulas } = line.quantity;

  return (
    <div role="row" className={`${LINE_GRID} relative isolate rounded-lg px-2 py-2.5 text-sm`}>
      <ChangeFlash value={line.total} />
      <div role="rowheader" className="col-span-2 row-start-1 flex min-w-0 items-start gap-2.5 @2xl:col-span-1">
        <span
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 rounded-[5px] ring-1 ring-foreground/10"
          style={{ backgroundColor: swatch }}
        />
        <span className="min-w-0">
          <span className="block truncate font-medium">{line.materialName}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {line.variantName ? `${line.variantName} · ` : ""}
            {regionCount} {regionCount === 1 ? "region" : "regions"}
          </span>
        </span>
      </div>
      <div role="cell" className="min-w-0 @2xl:text-right">
        <CellLabel>Quantity</CellLabel>
        <MathPopover title={`Quantity · ${title}`} lines={quantityLines(line, props)} align="start" className="text-left @2xl:text-right">
          {line.quantity.purchase.summary}
        </MathPopover>
      </div>
      <div role="cell" className="text-right">
        <CellLabel>Material</CellLabel>
        <MathPopover
          title={`Material cost · ${title}`}
          lines={[{ label: "Material", formula: formulas.materialCost }]}
          note={rateNote(line.rateEdited.material)}
        >
          <AnimatedNumber value={line.materialCost} format={formatINR} />
        </MathPopover>
      </div>
      <div role="cell" className="text-right">
        <CellLabel>Labour</CellLabel>
        <MathPopover
          title={`Labour cost · ${title}`}
          lines={[{ label: "Labour", formula: formulas.laborCost }]}
          note={rateNote(line.rateEdited.labor)}
        >
          <AnimatedNumber value={line.laborCost} format={formatINR} />
        </MathPopover>
      </div>
      <div role="cell" className="col-start-3 row-start-1 text-right font-medium @2xl:col-start-auto @2xl:row-start-auto">
        <AnimatedNumber value={line.total} format={formatINR} />
      </div>
    </div>
  );
}
