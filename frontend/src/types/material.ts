import type { RegionType } from "@/data/region-types";

export type MaterialCategory =
  | "paint"
  | "texture"
  | "stone"
  | "tile"
  | "panel"
  | "railing";

/** Unit the purchased quantity is expressed in. */
export type QuantityUnit = "litre" | "sqft" | "piece" | "sheet" | "rft";

/** Unit a rate is charged per. */
export type RateUnit = "litre" | "sqft" | "rft";

export type Durability = "Low" | "Medium" | "High";

/** Procedural texture generators implemented in lib/imaging/textures.ts */
export type TextureId =
  | "flat"
  | "texture-sand"
  | "texture-stucco"
  | "stone-slate"
  | "stone-sandstone"
  | "stone-ledge"
  | "tile-brick"
  | "tile-porcelain"
  | "panel-acp"
  | "panel-wood"
  | "railing-glass"
  | "railing-ms"
  | "railing-ss";

/** Parameters that drive the quantity formula for a material. */
export type QuantityParams =
  | {
      kind: "paint";
      coats: number;
      coverageSqftPerLitrePerCoat: number;
      primerCoverageSqftPerLitre: number;
      primerRatePerLitre: number;
      packSizesLitre: number[];
    }
  | { kind: "area" }
  | {
      kind: "tile";
      tileWidthFt: number;
      tileHeightFt: number;
      piecesPerBox: number;
    }
  | { kind: "sheet"; sheetWidthFt: number; sheetHeightFt: number }
  | { kind: "railing" };

export interface MaterialVariant {
  id: string;
  name: string;
  /** base color as hex, used by the texture generator and swatch */
  color: string;
}

export interface Material {
  id: string;
  name: string;
  category: MaterialCategory;
  allowedRegionTypes: RegionType[];
  quantityUnit: QuantityUnit;
  params: QuantityParams;
  wastagePct: number;
  materialRate: number;
  materialRateUnit: RateUnit;
  laborRate: number;
  laborRateUnit: RateUnit;
  durability: Durability;
  maintenance: string;
  lifespanYears: string;
  textureId: TextureId;
  variants: MaterialVariant[];
  description: string;
  /** "Why this material?" suitability notes */
  suitability: string;
}
