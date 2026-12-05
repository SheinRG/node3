"use client";

import { Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCalibration } from "@/hooks/use-calibration";
import { REFERENCE_PRESETS, formatNumber } from "@/lib/estimation";
import { cn } from "@/lib/utils";
import { useScaleTools } from "@/lib/editor/scale-tool-store";
import { useEditorStore } from "@/stores/editor-store";
import type { ReferencePreset } from "@/types/project";

function setLength(lengthFt: number, preset: ReferencePreset) {
  useScaleTools.getState().setPending(lengthFt, preset);
  const { scale, setScale } = useEditorStore.getState();
  if (scale.reference) setScale({ reference: { ...scale.reference, lengthFt, preset } });
}

export function ReferenceSection() {
  const reference = useEditorStore((s) => s.scale.reference);
  const tool = useEditorStore((s) => s.tool);
  const crossCheckWidthFt = useEditorStore((s) => s.scale.crossCheckWidthFt);
  const calibration = useCalibration();
  const pending = useScaleTools((s) => s.preset);
  const active = reference?.preset ?? pending;
  const startDrawing = () => useEditorStore.getState().setTool("reference");

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium">2. Reference measurement <span className="text-muted-foreground">(required)</span></h3>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Draw a line along something you know the size of, like a door&apos;s height, then confirm its real length.
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        {REFERENCE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setLength(p.lengthFt, p.id)}
            aria-pressed={active === p.id}
            className={cn(
              "rounded-lg border px-2.5 py-2 text-left text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active === p.id ? "border-primary bg-terracotta-soft" : "bg-card hover:bg-accent",
            )}
          >
            <span className="block font-medium">{p.label}</span>
            <span className="tabular text-muted-foreground">{p.lengthFt} ft</span>
          </button>
        ))}
        <div className={cn("rounded-lg border px-2.5 py-2", active === "custom" ? "border-primary bg-terracotta-soft" : "bg-card")}>
          <Label htmlFor="ref-custom" className="text-xs font-medium">Custom (ft)</Label>
          <Input
            id="ref-custom"
            key={`${reference?.lengthFt ?? ""}-${active}`}
            type="number"
            inputMode="decimal"
            min={0.5}
            step={0.5}
            defaultValue={active === "custom" ? reference?.lengthFt : undefined}
            placeholder="e.g. 12"
            className="tabular mt-1 h-7 px-2 text-xs"
            onBlur={(e) => {
              const n = Number(e.currentTarget.value);
              if (Number.isFinite(n) && n > 0) setLength(n, "custom");
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          />
        </div>
      </div>
      <Button variant={reference ? "outline" : "default"} className="w-full" onClick={startDrawing} aria-pressed={tool === "reference"}>
        <Ruler aria-hidden="true" />
        {tool === "reference" ? "Click the two ends on the photo…" : reference ? "Redraw reference line" : "Draw reference line"}
      </Button>
      {reference && calibration?.ftPerPx && (
        <p className="tabular rounded-lg bg-background px-3 py-2 text-xs text-muted-foreground">
          Scale: 1 ft = {formatNumber(1 / calibration.ftPerPx, 1)} px on the straightened facade
        </p>
      )}
      <div>
        <Label htmlFor="cross-check" className="text-xs">Known facade width, optional cross-check (ft)</Label>
        <Input
          id="cross-check"
          type="number"
          inputMode="decimal"
          min={1}
          defaultValue={crossCheckWidthFt ?? undefined}
          placeholder="e.g. 30"
          className="tabular mt-1.5 h-9"
          onBlur={(e) => {
            const n = Number(e.currentTarget.value);
            useEditorStore.getState().setScale({ crossCheckWidthFt: Number.isFinite(n) && n > 0 ? n : null });
          }}
        />
        {calibration?.crossCheck?.warn && (
          <p role="alert" className="mt-2 rounded-lg bg-[#fbf1dc] px-3 py-2 text-xs text-[#8a5a00]">
            The two measurements disagree by {formatNumber(calibration.crossCheck.disagreementPct, 0)}%. Check the reference line and corners.
          </p>
        )}
      </div>
    </section>
  );
}

