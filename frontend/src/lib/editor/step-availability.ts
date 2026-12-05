import type { QualityReport } from "@/lib/imaging/quality";
import type { Design, Region, Scale } from "@/types/project";
import { EDITOR_STEPS, type EditorStep } from "./steps";

export interface StepAvailabilityInput {
  image: { path: string } | null;
  qualityReport: Pick<QualityReport, "overall"> | null;
  regions: ReadonlyArray<Pick<Region, "id" | "suggested">>;
  scale: Pick<Scale, "reference">;
  designs: ReadonlyArray<Pick<Design, "id" | "assignments">>;
  activeDesignId: string;
}

export interface StepState {
  available: boolean;
  /** the step's own work is done (drives the check mark and the rail fill) */
  complete: boolean;
  /** why the step is locked, for the tooltip; null when available */
  reason: string | null;
}

export type StepAvailability = Record<EditorStep, StepState>;

export function acceptedRegionIds(input: Pick<StepAvailabilityInput, "regions">): Set<string> {
  return new Set(input.regions.filter((r) => !r.suggested).map((r) => r.id));
}

/** Material assignments in the active design that point at accepted regions. */
export function activeAssignmentCount(input: StepAvailabilityInput): number {
  const design = input.designs.find((d) => d.id === input.activeDesignId);
  if (!design) return 0;
  const accepted = acceptedRegionIds(input);
  return Object.keys(design.assignments).filter((id) => accepted.has(id)).length;
}

/**
 * Prerequisites per step. Each step also needs every earlier step, so the
 * reason is always the first thing still missing.
 */
export function getStepAvailability(input: StepAvailabilityInput): StepAvailability {
  const hasImage = input.image !== null;
  const rejected = input.qualityReport?.overall === "reject";
  const hasRegions = acceptedRegionIds(input).size > 0;
  const hasScale = input.scale.reference !== null;
  const hasAssignment = activeAssignmentCount(input) > 0;

  const gates: Record<EditorStep, string | null> = {
    1: null,
    2: !hasImage
      ? "Upload a photo of your house first."
      : rejected
        ? "This photo can't be used. Upload a clearer one first."
        : null,
    3: hasRegions ? null : "Mark at least one region, such as a wall, first.",
    4: hasScale ? null : "Set a reference measurement first.",
    5: hasAssignment ? null : "Apply a material to at least one region first.",
  };
  const complete: Record<EditorStep, boolean> = {
    1: hasImage && !rejected,
    2: hasRegions,
    3: hasScale,
    4: hasAssignment,
    5: hasAssignment,
  };

  const result = {} as StepAvailability;
  let blocker: string | null = null;
  for (const step of EDITOR_STEPS) {
    blocker = blocker ?? gates[step];
    const available = blocker === null;
    result[step] = { available, complete: available && complete[step], reason: blocker };
  }
  return result;
}

/** The furthest step the user may open; used to pick the step on load. */
export function furthestAvailableStep(availability: StepAvailability): EditorStep {
  let furthest: EditorStep = 1;
  for (const step of EDITOR_STEPS) if (availability[step].available) furthest = step;
  return furthest;
}
