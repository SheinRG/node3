import type { RegionType } from "@/data/region-types";
import type { Material, MaterialCategory, MaterialVariant } from "@/types/material";

/**
 * Material catalog with the brief's default SAMPLE rates (INR). The UI labels
 * these "Sample rates, edit to match your local quotes".
 */

export const MATERIAL_CATEGORIES: readonly MaterialCategory[] = [
  "paint",
  "texture",
  "stone",
  "tile",
  "panel",
  "railing",
];

export const MATERIAL_CATEGORY_LABELS: Record<MaterialCategory, string> = {
  paint: "Paint",
  texture: "Texture finish",
  stone: "Stone cladding",
  tile: "Wall tiles",
  panel: "Panels",
  railing: "Railings",
};

const SURFACE_PAINT: RegionType[] = ["wall", "balcony", "pillar", "parapet", "roof_edge"];
const SURFACE_TEXTURE: RegionType[] = ["wall", "parapet", "pillar", "balcony"];
const SURFACE_STONE: RegionType[] = ["wall", "pillar", "parapet"];
const SURFACE_TILE: RegionType[] = ["wall", "pillar", "parapet"];
const SURFACE_PANEL: RegionType[] = ["wall", "balcony", "parapet", "roof_edge", "pillar"];
const RAILING_ONLY: RegionType[] = ["railing"];

const v = (id: string, name: string, color: string): MaterialVariant => ({ id, name, color });

const TEXTURE_RATES = { wastagePct: 8, materialRate: 40, laborRate: 22 } as const;
const STONE_RATES = { wastagePct: 10, materialRate: 170, laborRate: 65 } as const;
const TILE_RATES = { wastagePct: 8, materialRate: 85, laborRate: 45 } as const;
const TILE_PARAMS = { kind: "tile", tileWidthFt: 1, tileHeightFt: 2, piecesPerBox: 5 } as const;
const SHEET_PARAMS = { kind: "sheet", sheetWidthFt: 8, sheetHeightFt: 4 } as const;

const PER_SQFT = { materialRateUnit: "sqft", laborRateUnit: "sqft" } as const;
const PER_RFT = { quantityUnit: "rft", materialRateUnit: "rft", laborRateUnit: "rft" } as const;

export const MATERIALS: Material[] = [
  {
    id: "paint-emulsion",
    name: "Exterior emulsion paint",
    category: "paint",
    allowedRegionTypes: SURFACE_PAINT,
    quantityUnit: "litre",
    params: {
      kind: "paint",
      coats: 2,
      coverageSqftPerLitrePerCoat: 120,
      primerCoverageSqftPerLitre: 150,
      primerRatePerLitre: 220,
      packSizesLitre: [1, 4, 10, 20],
    },
    wastagePct: 5,
    materialRate: 380,
    materialRateUnit: "litre",
    laborRate: 14,
    laborRateUnit: "sqft",
    durability: "Medium",
    maintenance: "Wash down yearly; repaint every 5 to 7 years",
    lifespanYears: "5-7",
    textureId: "flat",
    variants: [
      v("ivory-white", "Ivory White", "#EFE8D8"),
      v("sand-beige", "Sand Beige", "#D8C29D"),
      v("terracotta", "Terracotta", "#B4583B"),
      v("ochre", "Ochre", "#C68F32"),
      v("sage", "Sage", "#8DA38A"),
      v("slate-blue", "Slate Blue", "#5A7190"),
      v("dove-grey", "Dove Grey", "#A5A29B"),
      v("charcoal", "Charcoal", "#404145"),
    ],
    description:
      "Acrylic exterior emulsion with a primer coat. Breathable, UV and algae resistant, the most economical way to refresh sound plaster.",
    suitability:
      "Paint: lowest upfront cost and easy to change later. Needs dry, crack-free plaster; lighter shades keep sun-facing walls cooler and fade less.",
  },
  {
    id: "texture-sand",
    name: "Sand texture finish",
    category: "texture",
    allowedRegionTypes: SURFACE_TEXTURE,
    quantityUnit: "sqft",
    params: { kind: "area" },
    ...TEXTURE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Gentle water wash every 1 to 2 years; recoat after about 10 years",
    lifespanYears: "8-10",
    textureId: "texture-sand",
    variants: [
      v("desert-sand", "Desert Sand", "#CDB38B"),
      v("warm-grey", "Warm Grey", "#A79E92"),
      v("off-white", "Off White", "#E6DFD0"),
      v("terracotta-dust", "Terracotta Dust", "#B7735A"),
    ],
    description:
      "Trowel-applied acrylic texture with a fine sand grain. Adds depth and hides hairline plaster cracks better than flat paint.",
    suitability:
      "Texture finish: good for large plain walls and parapets that show patchy plaster. The grain holds dust, so avoid it right next to busy roads.",
  },
  {
    id: "texture-stucco",
    name: "Stucco texture finish",
    category: "texture",
    allowedRegionTypes: SURFACE_TEXTURE,
    quantityUnit: "sqft",
    params: { kind: "area" },
    ...TEXTURE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Gentle water wash every 1 to 2 years; patch chips with matching compound",
    lifespanYears: "10-12",
    textureId: "texture-stucco",
    variants: [
      v("lime-white", "Lime White", "#ECE5D5"),
      v("mushroom", "Mushroom", "#B8AC9C"),
      v("clay", "Clay", "#A8674B"),
    ],
    description:
      "Mediterranean-style stucco with soft trowel marks. A warm, hand-finished look over standard cement plaster.",
    suitability:
      "Stucco: suits feature walls and boundary walls in villa-style homes. Best applied by an experienced applicator for an even pattern.",
  },
  {
    id: "stone-slate",
    name: "Slate grey stone cladding",
    category: "stone",
    allowedRegionTypes: SURFACE_STONE,
    quantityUnit: "sqft",
    params: { kind: "area" },
    ...STONE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Occasional jet wash; reseal every 3 to 5 years to limit staining",
    lifespanYears: "25+",
    textureId: "stone-slate",
    variants: [v("slate-grey", "Slate grey", "#5F6469")],
    description:
      "Natural split-face slate strips in cool grey tones. Very weather resistant and practically colour-fast.",
    suitability:
      "Stone cladding: heavy, best on ground-floor walls and pillars. On upper floors it needs mechanical anchoring, not just adhesive.",
  },
  {
    id: "stone-sandstone",
    name: "Sandstone cladding",
    category: "stone",
    allowedRegionTypes: SURFACE_STONE,
    quantityUnit: "sqft",
    params: { kind: "area" },
    ...STONE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Seal on installation and every 2 to 3 years; it is porous and can stain",
    lifespanYears: "25+",
    textureId: "stone-sandstone",
    variants: [v("dholpur-beige", "Dholpur beige", "#C9AE85")],
    description:
      "Warm beige sandstone panels with natural banding, a classic choice for Indian facades and compound walls.",
    suitability:
      "Sandstone: heavy, best on ground-floor walls, pillars and gate posts. Keep a sealer coat on it in rainy or coastal areas.",
  },
  {
    id: "stone-ledge",
    name: "Ledgestone cladding",
    category: "stone",
    allowedRegionTypes: SURFACE_STONE,
    quantityUnit: "sqft",
    params: { kind: "area" },
    ...STONE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Occasional jet wash; check for loose pieces every few years",
    lifespanYears: "25+",
    textureId: "stone-ledge",
    variants: [v("rustic-ledge", "Rustic mix", "#8C7B68")],
    description:
      "Stacked ledgestone panels with deep shadow lines, giving strong texture to pillars and feature walls.",
    suitability:
      "Ledgestone: heavy, best on ground-floor walls and pillars. Deep joints collect dust, so use it where rain can wash it.",
  },
  {
    id: "tile-brick",
    name: "Brick-look wall tiles",
    category: "tile",
    allowedRegionTypes: SURFACE_TILE,
    quantityUnit: "piece",
    params: TILE_PARAMS,
    ...TILE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Wipe or wash clean; re-grout joints every few years",
    lifespanYears: "20-25",
    textureId: "tile-brick",
    variants: [v("red-brick", "Red brick", "#A4523A")],
    description:
      "Vitrified 1 × 2 ft exterior tiles with an exposed-brick face. The brick look without the moss and seepage issues of real brick.",
    suitability:
      "Brick-look tiles: low maintenance and lighter than stone. Good for accent walls and pillars; needs a flat, true plaster base.",
  },
  {
    id: "tile-porcelain",
    name: "Porcelain grey wall tiles",
    category: "tile",
    allowedRegionTypes: SURFACE_TILE,
    quantityUnit: "piece",
    params: TILE_PARAMS,
    ...TILE_RATES,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Wipe or wash clean; re-grout joints every few years",
    lifespanYears: "20-25",
    textureId: "tile-porcelain",
    variants: [v("concrete-grey", "Concrete grey", "#8E8E8A")],
    description:
      "Matte porcelain 1 × 2 ft tiles in a concrete-grey finish. Near-zero water absorption and very stain resistant.",
    suitability:
      "Porcelain tiles: a clean modern look that survives heavy rain. Use exterior-grade adhesive; large walls need expansion joints.",
  },
  {
    id: "panel-acp",
    name: "ACP panels",
    category: "panel",
    allowedRegionTypes: SURFACE_PANEL,
    quantityUnit: "sheet",
    params: SHEET_PARAMS,
    wastagePct: 10,
    materialRate: 240,
    laborRate: 75,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Wash twice a year; inspect sealant joints yearly",
    lifespanYears: "15-20",
    textureId: "panel-acp",
    variants: [
      v("silver-metallic", "Silver metallic", "#B9BCBF"),
      v("graphite", "Graphite", "#4A4D52"),
      v("champagne", "Champagne", "#C8B48E"),
      v("pure-white", "Pure white", "#F1F1EE"),
    ],
    description:
      "Aluminium composite panels on an aluminium frame, in 8 × 4 ft sheets. Crisp, modern lines with seams that read as a grid.",
    suitability:
      "ACP: lightweight and fast to install on any floor. Choose fire-retardant (FR) core panels, and keep them away from kitchen exhausts.",
  },
  {
    id: "panel-wood",
    name: "HPL wood-look panels",
    category: "panel",
    allowedRegionTypes: SURFACE_PANEL,
    quantityUnit: "sheet",
    params: SHEET_PARAMS,
    wastagePct: 10,
    materialRate: 320,
    laborRate: 90,
    ...PER_SQFT,
    durability: "High",
    maintenance: "Wipe with mild soap; no polishing or varnish needed",
    lifespanYears: "10-15",
    textureId: "panel-wood",
    variants: [
      v("teak", "Teak", "#9A6A3F"),
      v("walnut", "Walnut", "#5E4030"),
      v("light-oak", "Light oak", "#C4A57A"),
    ],
    description:
      "Exterior-grade high-pressure laminate with a wood grain finish, in 8 × 4 ft sheets. The warmth of timber without termites or polishing.",
    suitability:
      "HPL wood-look: ideal for balcony fascias and feature strips. Needs a ventilated frame behind it; strong west sun can fade it over time.",
  },
  {
    id: "railing-glass",
    name: "Glass railing",
    category: "railing",
    allowedRegionTypes: RAILING_ONLY,
    ...PER_RFT,
    params: { kind: "railing" },
    wastagePct: 3,
    materialRate: 2200,
    laborRate: 350,
    durability: "High",
    maintenance: "Clean the glass monthly; check clamps and fittings yearly",
    lifespanYears: "20+",
    textureId: "railing-glass",
    variants: [v("clear", "Clear toughened", "#CFE3E6"), v("frosted", "Frosted", "#E4ECEC")],
    description:
      "Toughened laminated glass panels in stainless steel spigots or a base channel. Keeps balcony views open.",
    suitability:
      "Glass railing: the most open, modern look. Use toughened laminated glass only; shows water spots, so plan for regular cleaning.",
  },
  {
    id: "railing-ms",
    name: "MS railing",
    category: "railing",
    allowedRegionTypes: RAILING_ONLY,
    ...PER_RFT,
    params: { kind: "railing" },
    wastagePct: 5,
    materialRate: 850,
    laborRate: 200,
    durability: "Medium",
    maintenance: "Repaint every 2 to 3 years to prevent rust",
    lifespanYears: "10-15",
    textureId: "railing-ms",
    variants: [v("matte-black", "Matte black", "#2B2B2B"), v("charcoal-grey", "Charcoal grey", "#4B4E52")],
    description:
      "Mild steel vertical-bar railing, primed and enamel painted. Strong, simple and easy for any local fabricator to repair.",
    suitability:
      "MS railing: the budget choice. Rusts if the paint chips, so it needs repainting more often in coastal and high-rainfall cities.",
  },
  {
    id: "railing-ss",
    name: "SS railing",
    category: "railing",
    allowedRegionTypes: RAILING_ONLY,
    ...PER_RFT,
    params: { kind: "railing" },
    wastagePct: 5,
    materialRate: 1600,
    laborRate: 250,
    durability: "High",
    maintenance: "Wipe occasionally; no painting needed",
    lifespanYears: "25+",
    textureId: "railing-ss",
    variants: [v("brushed-steel", "Brushed steel", "#B4B8BB")],
    description:
      "Stainless steel balusters and handrail with a brushed finish. Rust-free and nearly maintenance-free.",
    suitability:
      "SS railing: costs more than MS but never needs paint. Ask for grade 304, or 316 within a few kilometres of the sea.",
  },
];

const MATERIAL_BY_ID = new Map(MATERIALS.map((m) => [m.id, m]));

export function getMaterial(id: string): Material | undefined {
  return MATERIAL_BY_ID.get(id);
}

export function getVariant(material: Material, variantId: string | null): MaterialVariant | undefined {
  return variantId === null ? undefined : material.variants.find((x) => x.id === variantId);
}

export function isMaterialAllowed(material: Material, regionType: RegionType): boolean {
  return material.allowedRegionTypes.includes(regionType);
}
