"use client";

import { useEstimate } from "@/hooks/use-estimate";
import { CostCharts } from "../estimate/cost-charts";
import { EstimateSettings } from "../estimate/estimate-settings";
import { LineItems } from "../estimate/line-items";
import { MeasurementsTable } from "../estimate/measurements-table";
import { RatesTable } from "../estimate/rates-table";
import { TotalsBlock } from "../estimate/totals-block";

/** Step 5: settings, measurements, line items with "show the math", totals, charts and rates. */
export function EstimatePanel() {
  const { estimate, measurements } = useEstimate();
  return (
    <div className="space-y-6 p-5">
      <EstimateSettings />
      {!estimate ? (
        <p className="text-sm text-muted-foreground">Calculating…</p>
      ) : (
        <>
          <TotalsBlock estimate={estimate} />
          <CostCharts estimate={estimate} />
          <section className="space-y-2">
            <h3 className="text-sm font-medium">Line items</h3>
            <LineItems estimate={estimate} measurements={measurements.byRegionId} />
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-medium">Measurements</h3>
            <MeasurementsTable list={measurements.list} />
          </section>
          <RatesTable estimate={estimate} />
        </>
      )}
    </div>
  );
}
