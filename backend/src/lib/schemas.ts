import { z } from "zod";
import { MATERIAL_CATEGORIES, REGION_TYPES } from "./domain.js";
import { badRequest } from "./http-error.js";
import { parseBase64Image, type ImageMimeType } from "./image-data.js";

/** Request body schemas for the AI routes. */

function base64Image(field: string, allowed: readonly ImageMimeType[]) {
  return z.string().transform((value, ctx) => {
    const image = parseBase64Image(value);
    if (!image || !allowed.includes(image.mimeType)) {
      ctx.addIssue({
        code: "custom",
        message: `${field} must be a base64 ${allowed.map((type) => type.slice(6).toUpperCase()).join(" or ")} image`,
      });
      return z.NEVER;
    }
    return image;
  });
}

const photo = base64Image("image", ["image/jpeg", "image/png", "image/webp"]);
const dimension = z.number().int().min(16).max(8192);

/** Short single-line text that ends up inside an AI prompt. */
const promptText = z
  .string()
  .max(80)
  .transform((value) => value.replace(/[\p{Cc}\p{Cf}]+/gu, " ").replace(/\s+/g, " ").trim())
  .pipe(z.string().min(1));

export const renderAssignmentSchema = z.object({
  regionType: z.enum(REGION_TYPES),
  regionLabel: promptText,
  materialName: promptText,
  variantName: promptText.nullish().transform((value) => value ?? null),
  category: z.enum(MATERIAL_CATEGORIES),
});
export type RenderAssignment = z.infer<typeof renderAssignmentSchema>;

export const renderRequestSchema = z.object({
  image: photo,
  /** White = area to change. Must have the same pixel size as the image. */
  mask: base64Image("mask", ["image/png"])
    .nullish()
    .transform((value) => value ?? null),
  width: dimension,
  height: dimension,
  assignments: z.array(renderAssignmentSchema).min(1).max(60),
});
export type RenderRequest = z.infer<typeof renderRequestSchema>;

export const detectRequestSchema = z.object({
  image: photo,
  width: dimension,
  height: dimension,
});
export type DetectRequest = z.infer<typeof detectRequestSchema>;

/** Validates `body` or throws a 400 with a readable message. */
export function parseBody<T extends z.ZodType>(schema: T, body: unknown): z.infer<T> {
  const result = schema.safeParse(body);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const where = issue && issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
  throw badRequest(`Invalid request. ${where}${issue?.message ?? "Unexpected body"}`);
}
