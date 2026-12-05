"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useEditorStore } from "@/stores/editor-store";
import type { SettingsPatch } from "@/stores/editor-types";

const FIELDS: { key: keyof SettingsPatch; label: string; min: number; max: number; step: number; hint?: string }[] = [
  { key: "paintCoats", label: "Paint coats", min: 1, max: 4, step: 1 },
  { key: "contingencyPct", label: "Contingency %", min: 0, max: 50, step: 1 },
  { key: "facadeMultiplier", label: "Similar sides", min: 1, max: 8, step: 1, hint: "Apply the same design to N similar sides of the house." },
  { key: "defaultPillarSides", label: "Pillar faces", min: 1, max: 8, step: 1 },
  { key: "defaultRailingHeightFt", label: "Railing height (ft)", min: 1, max: 10, step: 0.5 },
];

/** Project-wide estimate settings (coats, contingency, GST, facade multiplier...). */
export function EstimateSettings() {
  const settings = useEditorStore((s) => s.settings);
  const update = (patch: SettingsPatch) => useEditorStore.getState().updateSettings(patch);

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium">Settings</h3>
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map((f) => (
          <div key={f.key} title={f.hint}>
            <Label htmlFor={`set-${f.key}`} className="text-xs text-muted-foreground">{f.label}</Label>
            <Input
              id={`set-${f.key}`}
              key={String(settings[f.key])}
              type="number"
              min={f.min}
              max={f.max}
              step={f.step}
              defaultValue={Number(settings[f.key])}
              className="tabular mt-1 h-8"
              onBlur={(e) => {
                const n = Number(e.currentTarget.value);
                if (!Number.isFinite(n)) return;
                const v = Math.min(f.max, Math.max(f.min, f.step === 1 ? Math.round(n) : n));
                update({ [f.key]: v });
              }}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          </div>
        ))}
        <div>
          <Label htmlFor="set-gst" className="text-xs text-muted-foreground">GST {settings.gstPct}%</Label>
          <div className="mt-2.5">
            <Switch id="set-gst" checked={settings.gstEnabled} onCheckedChange={(v) => update({ gstEnabled: v })} />
          </div>
        </div>
      </div>
    </section>
  );
}
