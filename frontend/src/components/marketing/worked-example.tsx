"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { cn } from "@/lib/utils";
import {
  SAMPLE_WALL as W,
  computeWallExample,
  describePacks,
  formatINR,
  formatNumber,
} from "./worked-example-math";

const COAT_OPTIONS = [1, 2, 3] as const;
const litres = (n: number) => `${formatNumber(n, 2)} L`;

/** One wall, from net area to rupees. `interactive` adds a coats toggle that re-runs the math live. */
export function WorkedExample({ interactive = false, className }: { interactive?: boolean; className?: string }) {
  const [coats, setCoats] = useState<number>(W.coats);
  const coatsLabelId = useId();
  const ex = computeWallExample(coats);

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border bg-card shadow-lifted", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Wall 1 · Front elevation
          </p>
          <p className="mt-1 font-display text-2xl leading-tight">Exterior emulsion paint</p>
        </div>
        <span className="rounded-full bg-sage-soft px-2.5 py-1 text-xs font-medium text-sage">
          Sample rates
        </span>
      </div>

      <div className="space-y-4 px-5 py-5 sm:px-6">
        <Row
          step="01"
          label="Net wall area"
          detail="Gross wall minus the window and door it overlaps"
          value={<span className="tabular">{formatNumber(W.netAreaSqft)} sqft</span>}
        />
        <Row
          step="02"
          label="Paint needed"
          detail={`${W.netAreaSqft} × ${coats} coat${coats > 1 ? "s" : ""} ÷ ${W.coverageSqftPerLitrePerCoat} sqft/L × ${1 + W.wastage}`}
          value={<AnimatedNumber value={ex.paintLitres} format={litres} />}
        />
        <Row
          step="03"
          label="Round up to packs"
          detail={`Least litres, then fewest packs: ${describePacks(ex.paintPlan)}`}
          value={<AnimatedNumber value={ex.paintPlan.totalLitres} format={(n) => `${Math.round(n)} L`} />}
        />
        <Row
          step="04"
          label="Primer"
          detail={`${W.netAreaSqft} ÷ ${W.primerCoverageSqftPerLitre} sqft/L = ${formatNumber(ex.primerLitres, 2)} L → ${describePacks(ex.primerPlan)}`}
          value={<span className="tabular">{ex.primerPlan.totalLitres} L</span>}
        />
      </div>

      <div className="border-t border-dashed border-border bg-muted/40 px-5 py-4 sm:px-6">
        <dl className="space-y-2 text-sm">
          <CostLine
            label="Paint"
            formula={`${ex.paintPlan.totalLitres} L × ${formatINR(W.paintRatePerLitre)}`}
            value={ex.paintCost}
          />
          <CostLine
            label="Primer"
            formula={`${ex.primerPlan.totalLitres} L × ${formatINR(W.primerRatePerLitre)}`}
            value={ex.primerCost}
          />
          <CostLine
            label="Labour"
            formula={`${W.netAreaSqft} sqft × ${formatINR(W.labourRatePerSqft)}`}
            value={ex.labourCost}
          />
        </dl>
        <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-border pt-4">
          <span className="text-sm font-medium">Material + labour subtotal</span>
          <AnimatedNumber
            value={ex.subtotal}
            format={formatINR}
            className="font-display text-3xl leading-none text-foreground"
          />
        </div>
      </div>

      {interactive ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 sm:px-6">
          <span id={coatsLabelId} className="text-xs text-muted-foreground">
            Try a different number of coats
          </span>
          <div role="group" aria-labelledby={coatsLabelId} className="flex rounded-lg border border-border bg-background p-0.5">
            {COAT_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={coats === n}
                onClick={() => setCoats(n)}
                className={cn(
                  "h-7 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  coats === n ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {n} coat{n > 1 ? "s" : ""}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Row({ step, label, detail, value }: { step: string; label: string; detail: string; value: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-3">
      <span className="font-mono text-[11px] text-muted-foreground tabular">{step}</span>
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="mt-0.5 font-mono text-xs leading-relaxed break-words text-muted-foreground">{detail}</p>
      </div>
      <span className="text-right text-sm font-medium whitespace-nowrap">{value}</span>
    </div>
  );
}

function CostLine({ label, formula, value }: { label: string; formula: string; value: number }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-x-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 truncate font-mono text-xs text-muted-foreground">{formula}</dd>
      <dd className="text-right font-medium">
        <AnimatedNumber value={value} format={formatINR} />
      </dd>
    </div>
  );
}
