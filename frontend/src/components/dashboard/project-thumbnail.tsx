"use client";

import Image from "next/image";
import { useState } from "react";
import { HouseElevation } from "@/components/brand/house-elevation";
import { cn } from "@/lib/utils";

/**
 * Card cover: the signed image URL if we have one, otherwise a blueprint
 * placeholder. Remount with `key={url}` so a new URL resets the state.
 */
export function ProjectThumbnail({ url }: { url: string | null }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!url || failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-blueprint px-10">
        <HouseElevation caption={null} className="max-w-[220px] text-sage/45" />
      </div>
    );
  }

  return (
    <>
      <div className="absolute inset-0 bg-stage" />
      <Image
        src={url}
        alt=""
        fill
        unoptimized
        sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          "object-cover transition-[opacity,scale] duration-500 ease-out group-hover:scale-[1.03]",
          loaded ? "opacity-100" : "opacity-0",
        )}
      />
    </>
  );
}
