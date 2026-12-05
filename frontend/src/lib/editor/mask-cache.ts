import { decodeRLE } from "@/lib/imaging/rle";
import type { BinaryMask } from "@/types/geometry";
import type { RLEMask } from "@/types/project";

/**
 * Decoded masks keyed by their RLE object. RLE objects in the editor store
 * are immutable (every edit stores a new object), so identity is a safe key
 * and entries disappear with the regions that own them.
 *
 * Returned masks are shared: never mutate them; clone first (cloneMask).
 */
const cache = new WeakMap<RLEMask, BinaryMask>();

export function getDecodedMask(rle: RLEMask): BinaryMask {
  let mask = cache.get(rle);
  if (!mask) {
    mask = decodeRLE(rle);
    cache.set(rle, mask);
  }
  return mask;
}

/** Seeds the cache when the caller already has the binary mask it just encoded. */
export function primeMaskCache(rle: RLEMask, mask: BinaryMask): void {
  cache.set(rle, mask);
}
