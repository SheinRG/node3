"use client";

import { REGION_TYPE_META } from "@/data/region-types";
import { formatNumber, formatRft, formatSqft, type RegionMeasurement } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import { useRegionLookup } from "./use-region-lookup";

const GRID =
  "grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 @2xl:grid-cols-[minmax(0,1fr)_6rem_7rem_7rem_8rem_6rem] @2xl:items-center";
const HEADERS = ["Region", "Type", "Gross", "Openings", "Net", "± band"] as const;

function bandText(m: RegionMeasurement): string {
  const value = m.lengthRft ?? m.netAreaSqft;
  const unit = m.lengthRft !== null ? "rft" : "sqft";
  return `±${formatNumber((value * m.accuracyPct) / 100, 1)} ${unit}`;
}

function MeasurementRow({ m, label }: { m: RegionMeasurement; label: string }) {
  const meta = REGION_TYPE_META[m.type];
  const net = m.lengthRft !== null ? formatRft(m.lengthRft) : formatSqft(m.netAreaSqft);
  const openings = meta.isOpening || m.lengthRft !== null ? "—" : `− ${formatSqft(m.openingsSqft)}`;
  const detail =
    m.lengthRft !== null
      ? `${formatSqft(m.grossAreaSqft)} face area`
      : meta.isOpening
        ? "Opening, subtracted from walls"
        : `${formatSqft(m.grossAreaSqft)} gross ${openings}`;

  return (
    <div role="row" title={m.method} className={cn(GRID, "border-t px-2 py-2 text-sm")}>
      <div role="rowheader" className="flex min-w-0 items-center gap-2">
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: meta.color }} />
        <span className="truncate font-medium">{label}</span>
      </div>
      <div role="cell" className="sr-only text-muted-foreground @2xl:not-sr-only">
        {meta.label}
      </div>
      <div role="cell" className="tabular sr-only text-right @2xl:not-sr-only">
        {formatSqft(m.grossAreaSqft)}
      </div>
      <div role="cell" className="tabular sr-only text-right text-muted-foreground @2xl:not-sr-only">
        {openings}
      </div>
      <div role="cell" className={cn("tabular text-right font-medium", meta.isOpening && "text-muted-foreground")}>
        {net}
      </div>
      <div role="cell" className="tabular sr-only text-right text-muted-foreground @2xl:not-sr-only">
        {bandText(m)}
      </div>
      <p aria-hidden="true" className="tabular col-span-2 truncate pl-4.5 text-xs text-muted-foreground @2xl:hidden">
        {meta.label} · {detail} · {bandText(m)}
      </p>
    </div>
  );
}

/** Per-region gross area, openings subtracted, net area (or running length) and ± band. */
export function MeasurementsTable({ list }: { list: readonly RegionMeasurement[] }) {
  const regions = useRegionLookup();
  if (list.length === 0) {
    return <p className="py-4 text-sm text-muted-foreground">No accepted regions to measure yet.</p>;
  }
  return (
    <div className="@container">
      <div role="table" aria-label="Measurements per region">
        <div role="row" className={cn(GRID, "sr-only px-2 pb-2 text-xs font-medium text-muted-foreground @2xl:not-sr-only @2xl:grid")}>
          {HEADERS.map((h, i) => (
            <span key={h} role="columnheader" className={cn(i > 1 && "text-right")}>
              {h}
            </span>
          ))}
        </div>
        {list.map((m) => (
          <MeasurementRow key={m.regionId} m={m} label={regions.get(m.regionId)?.label ?? "Region"} />
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Openings are subtracted only where they overlap a surface. Pillars count all their faces; railings are
        measured in running feet. Hover a row for the method used.
      </p>
    </div>
  );
}
