"use client";

import type { ReactNode } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { formatINR, formatINRRange, formatNumber, type Estimate } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import { ChangeFlash } from "./change-flash";
import { totalsMath } from "./estimate-math";
import { MathPopover } from "./math-popover";

function Row({ label, children, className }: { label: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3 py-1", className)}>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

/** Materials, labour, contingency, GST and the grand total with its ± band, each with its math. */
export function TotalsBlock({ estimate }: { estimate: Estimate }) {
  const math = totalsMath(estimate);
  const pct = (n: number) => `${formatNumber(n, 2)}%`;

  return (
    <dl className="rounded-xl border bg-background/60 px-3.5 py-2.5 text-sm">
      <Row label="Materials">
        <AnimatedNumber value={estimate.materialTotal} format={formatINR} />
      </Row>
      <Row label="Labour">
        <AnimatedNumber value={estimate.laborTotal} format={formatINR} />
      </Row>
      <Row label="Subtotal" className="border-t pt-1.5">
        <MathPopover title="Subtotal" lines={[{ label: "Subtotal", formula: math.subtotal }]}>
          <AnimatedNumber value={estimate.subtotal} format={formatINR} />
        </MathPopover>
      </Row>
      <Row label={`Contingency (${pct(estimate.contingencyPct)})`}>
        <MathPopover
          title="Contingency"
          lines={[{ label: "Contingency", formula: math.contingency }]}
          note="A buffer for site surprises such as plaster repair. Change it in Settings."
        >
          <AnimatedNumber value={estimate.contingency} format={formatINR} />
        </MathPopover>
      </Row>
      <Row label={estimate.gstEnabled ? `GST (${pct(estimate.gstPct)})` : "GST (off)"}>
        {math.gst ? (
          <MathPopover title="GST" lines={[{ label: "GST", formula: math.gst }]} note="Charged on subtotal + contingency.">
            <AnimatedNumber value={estimate.gst} format={formatINR} />
          </MathPopover>
        ) : (
          <span className="tabular text-muted-foreground">{formatINR(0)}</span>
        )}
      </Row>
      <div className="relative isolate -mx-2 mt-1 flex items-baseline justify-between gap-3 rounded-lg border-t px-2 pt-2.5 pb-1">
        <dt className="font-medium">Grand total</dt>
        <dd className="text-right">
          <ChangeFlash value={estimate.grandTotal} />
          <MathPopover
              title="Grand total"
              lines={[
                { label: "Total", formula: math.grandTotal },
                { label: "Accuracy band", formula: math.band },
              ]}
              note={
                estimate.facadeMultiplier > 1
                  ? `Includes ${estimate.facadeMultiplier} similar sides (facade multiplier).`
                  : "The band reflects how precisely the photo could be measured."
              }
              className="font-display text-2xl"
            >
              <AnimatedNumber value={estimate.grandTotal} format={formatINR} />
            </MathPopover>
            <span className="ml-1.5 text-xs text-muted-foreground">(±{formatNumber(estimate.accuracyPct, 0)}%)</span>
            <span className="tabular mt-0.5 block text-xs text-muted-foreground">
              Likely range {formatINRRange(estimate.low, estimate.high)}
            </span>
        </dd>
      </div>
    </dl>
  );
}
