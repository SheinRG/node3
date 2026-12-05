/** Sample photos shipped in /public/samples, opened via `/project/{id}?sample=house-1`. */
export const SAMPLE_PHOTOS = { "house-1": "/samples/house-1.jpg" } as const;
export type SampleId = keyof typeof SAMPLE_PHOTOS;

export function isSampleId(value: unknown): value is SampleId {
  return typeof value === "string" && Object.hasOwn(SAMPLE_PHOTOS, value);
}
