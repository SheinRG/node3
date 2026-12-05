import type { RegionType } from "./domain.js";

/** The fields of a region -> material assignment that matter for the prompt. */
export interface PromptAssignment {
  regionType: RegionType;
  regionLabel: string;
  materialName: string;
  variantName: string | null;
}

const NAMES: Record<RegionType, { one: string; many: string }> = {
  wall: { one: "wall", many: "walls" },
  window: { one: "window", many: "windows" },
  door: { one: "door", many: "doors" },
  balcony: { one: "balcony", many: "balconies" },
  pillar: { one: "pillar", many: "pillars" },
  parapet: { one: "parapet", many: "parapets" },
  railing: { one: "railing", many: "railings" },
  gate: { one: "gate", many: "gates" },
  roof_edge: { one: "roof edge", many: "roof edges" },
};

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** "Terracotta" + "Exterior emulsion paint" -> "Terracotta exterior emulsion paint" */
export function describeMaterial({ materialName, variantName }: PromptAssignment): string {
  if (!variantName) return materialName;
  if (materialName.toLowerCase().includes(variantName.toLowerCase())) return materialName;
  return `${variantName} ${lowerFirst(materialName)}`;
}

/**
 * One "surface → material" phrase per region type. When every region of a type
 * gets the same material we say "walls → X"; otherwise each region is listed by
 * its label ("Wall 1 → X; Wall 2 → Y").
 */
export function describeChanges(assignments: readonly PromptAssignment[]): string[] {
  const byType = new Map<RegionType, PromptAssignment[]>();
  for (const assignment of assignments) {
    const group = byType.get(assignment.regionType) ?? [];
    group.push(assignment);
    byType.set(assignment.regionType, group);
  }

  const changes: string[] = [];
  for (const [type, group] of byType) {
    const materials = new Set(group.map(describeMaterial));
    const [first] = group;
    if (materials.size === 1 && first) {
      const surface = group.length > 1 ? NAMES[type].many : NAMES[type].one;
      changes.push(`${surface} → ${describeMaterial(first)}`);
    } else {
      for (const assignment of group) {
        changes.push(`${assignment.regionLabel} → ${describeMaterial(assignment)}`);
      }
    }
  }
  return [...new Set(changes)];
}

/** Builds the instruction sent to the image-editing model. Pure and unit tested. */
export function buildRenderPrompt(assignments: readonly PromptAssignment[]): string {
  const changedTypes = new Set(assignments.map((assignment) => assignment.regionType));
  const keep = [
    "building geometry",
    "camera angle",
    changedTypes.has("window") ? null : "windows",
    changedTypes.has("door") ? null : "doors",
    "surroundings",
    "sky",
  ].filter((item): item is string => item !== null);

  return [
    "Photorealistic exterior renovation of this exact house photo.",
    `Keep the ${keep.join(", ")} and lighting unchanged.`,
    `Only change these surfaces: ${describeChanges(assignments).join("; ")}.`,
    "Render each material at a realistic scale with natural texture, joints and shading that follow the photo's perspective and light.",
    "Do not add or remove any structure.",
  ].join(" ");
}
