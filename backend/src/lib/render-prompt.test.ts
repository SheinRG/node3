import { describe, expect, it } from "vitest";
import { buildRenderPrompt, describeChanges, describeMaterial, type PromptAssignment } from "./render-prompt.js";

const wall = (label: string, variantName: string | null = "Terracotta"): PromptAssignment => ({
  regionType: "wall",
  regionLabel: label,
  materialName: "Exterior emulsion paint",
  variantName,
});

const pillar: PromptAssignment = {
  regionType: "pillar",
  regionLabel: "Pillar 1",
  materialName: "Stone cladding",
  variantName: "Slate grey",
};

describe("describeMaterial", () => {
  it("puts the variant in front of the material name", () => {
    expect(describeMaterial(wall("Wall 1"))).toBe("Terracotta exterior emulsion paint");
    expect(describeMaterial(pillar)).toBe("Slate grey stone cladding");
  });

  it("uses the material name alone when there is no variant", () => {
    expect(describeMaterial(wall("Wall 1", null))).toBe("Exterior emulsion paint");
  });

  it("does not repeat a variant already contained in the material name", () => {
    expect(describeMaterial({ ...pillar, materialName: "Slate grey stone", variantName: "slate grey" })).toBe(
      "Slate grey stone",
    );
  });
});

describe("describeChanges", () => {
  it("groups regions of the same type that share a material", () => {
    expect(describeChanges([wall("Wall 1"), wall("Wall 2"), pillar])).toEqual([
      "walls → Terracotta exterior emulsion paint",
      "pillar → Slate grey stone cladding",
    ]);
  });

  it("lists regions by label when the same type gets different materials", () => {
    expect(describeChanges([wall("Front wall"), wall("Side wall", "Sage green")])).toEqual([
      "Front wall → Terracotta exterior emulsion paint",
      "Side wall → Sage green exterior emulsion paint",
    ]);
  });

  it("uses friendly names for multi-word types", () => {
    const edge: PromptAssignment = {
      regionType: "roof_edge",
      regionLabel: "Roof edge 1",
      materialName: "ACP panels",
      variantName: null,
    };
    expect(describeChanges([edge])).toEqual(["roof edge → ACP panels"]);
  });
});

describe("buildRenderPrompt", () => {
  it("builds the full instruction", () => {
    expect(buildRenderPrompt([wall("Wall 1"), wall("Wall 2"), { ...pillar }, { ...pillar, regionLabel: "Pillar 2" }])).toBe(
      "Photorealistic exterior renovation of this exact house photo. " +
        "Keep the building geometry, camera angle, windows, doors, surroundings, sky and lighting unchanged. " +
        "Only change these surfaces: walls → Terracotta exterior emulsion paint; pillars → Slate grey stone cladding. " +
        "Render each material at a realistic scale with natural texture, joints and shading that follow the photo's perspective and light. " +
        "Do not add or remove any structure.",
    );
  });

  it("does not ask to keep doors unchanged when doors get a new material", () => {
    const door: PromptAssignment = {
      regionType: "door",
      regionLabel: "Main door",
      materialName: "HPL wood-look panels",
      variantName: null,
    };
    const prompt = buildRenderPrompt([door]);
    expect(prompt).toContain("Keep the building geometry, camera angle, windows, surroundings, sky and lighting unchanged.");
    expect(prompt).toContain("Only change these surfaces: door → HPL wood-look panels.");
  });
});
