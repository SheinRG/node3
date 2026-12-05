import { DEFAULT_SETTINGS, type ProjectSettings } from "@/types/project";
import { clamp } from "./math";

function numberIn(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? clamp(value, min, max) : fallback;
}

function integerIn(value: unknown, min: number, max: number, fallback: number): number {
  return Math.round(numberIn(value, min, max, fallback));
}

/**
 * Coerces possibly malformed settings into the ranges of `settingsSchema`:
 * out-of-range numbers are clamped, missing / non-finite ones use defaults.
 */
export function sanitizeSettings(
  settings: Partial<ProjectSettings> | null | undefined,
): ProjectSettings {
  const s = settings ?? {};
  const d = DEFAULT_SETTINGS;
  return {
    schemaVersion: d.schemaVersion,
    paintCoats: integerIn(s.paintCoats, 1, 4, d.paintCoats),
    contingencyPct: numberIn(s.contingencyPct, 0, 50, d.contingencyPct),
    gstEnabled: typeof s.gstEnabled === "boolean" ? s.gstEnabled : d.gstEnabled,
    gstPct: numberIn(s.gstPct, 0, 40, d.gstPct),
    facadeMultiplier: integerIn(s.facadeMultiplier, 1, 8, d.facadeMultiplier),
    defaultPillarSides: integerIn(s.defaultPillarSides, 1, 8, d.defaultPillarSides),
    defaultRailingHeightFt: numberIn(s.defaultRailingHeightFt, 0.5, 20, d.defaultRailingHeightFt),
  };
}
