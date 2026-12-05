import { z } from "zod";

/**
 * Public (browser-safe) environment. Everything is optional: without the
 * backend URL the optional AI features simply show an info dialog.
 * `process.env.NEXT_PUBLIC_*` must be referenced literally so Next.js inlines it.
 */
const blank = (value: string | undefined) =>
  value === undefined || value.trim() === "" ? undefined : value.trim();

const httpUrl = z
  .url({ protocol: /^https?$/ })
  .transform((value) => value.replace(/\/+$/, ""));

const publicEnvSchema = z.object({
  apiUrl: httpUrl.optional().catch(undefined),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export const publicEnv: PublicEnv = publicEnvSchema.parse({
  apiUrl: blank(process.env.NEXT_PUBLIC_API_URL),
});
