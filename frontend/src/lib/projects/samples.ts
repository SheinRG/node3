import "server-only";
import fs from "node:fs";
import path from "node:path";

/** Sample photos are optional files the owner drops into /public/samples. */

export const SAMPLE_HOUSE_ID = "house-1";

function exists(...segments: string[]): boolean {
  try {
    return fs.existsSync(path.join(process.cwd(), "public", "samples", ...segments));
  } catch {
    return false;
  }
}

export function hasSampleHouse(): boolean {
  return exists("house-1.jpg");
}

export function hasAuthHouseImage(): boolean {
  return exists("auth-house.jpg");
}
