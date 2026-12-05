"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getMaterial } from "@/data/materials";
import type { Estimate } from "@/lib/estimation";
import { useEditorStore } from "@/stores/editor-store";
import { nextRateOverride, parseNumberInput } from "./rate-input";

/** Editable material + labour rates for the materials in use. Edited rates get a dot. */
export function RatesTable({ estimate }: { estimate: Estimate }) {
  const overrides = useEditorStore((s) => s.rateOverrides);
  const ids = [...new Set(estimate.lines.map((l) => l.materialId))];

  const edit = (materialId: string, field: "materialRate" | "laborRate", text: string) => {
    const m = getMaterial(materialId);
    const parsed = parseNumberInput(text);
    if (!m || !parsed.ok) return;
    const next = nextRateOverride({ materialRate: m.materialRate, laborRate: m.laborRate }, overrides[materialId], { field, value: parsed.value });
    useEditorStore.getState().setRateOverride(materialId, next);
  };

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">Rates</h3>
        <Button size="sm" variant="ghost" disabled={Object.keys(overrides).length === 0} onClick={() => useEditorStore.getState().resetRates()}>
          <RotateCcw aria-hidden="true" /> Reset to defaults
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Sample rates, edit to match your local quotes.</p>
      <ul className="space-y-2">
        {ids.map((id) => {
          const m = getMaterial(id);
          if (!m) return null;
          const o = overrides[id];
          const edited = o !== undefined;
          return (
            <li key={id} className="rounded-lg border bg-card p-2.5">
              <p className="flex items-center gap-1.5 text-xs font-medium">
                {edited && <span className="size-1.5 rounded-full bg-primary" aria-label="edited" />}
                {m.name}
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["materialRate", "laborRate"] as const).map((field) => (
                  <label key={field} className="text-[11px] text-muted-foreground">
                    {field === "materialRate" ? `Material ₹/${m.materialRateUnit === "litre" ? "L" : m.materialRateUnit}` : `Labour ₹/${m.laborRateUnit}`}
                    <Input
                      key={`${o?.[field] ?? m[field]}`}
                      type="number"
                      min={0}
                      defaultValue={o?.[field] ?? m[field]}
                      className="tabular mt-0.5 h-8 text-right"
                      onBlur={(e) => edit(id, field, e.currentTarget.value)}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                    />
                  </label>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
