"use client";

import { motion } from "motion/react";
import Image from "next/image";

interface PhotoPreviewProps {
  src: string | null;
  width?: number;
  height?: number;
  /** soft sweep over the photo while it is being checked / uploaded */
  busy?: boolean;
}

/** The candidate photo: scales in from 0.96 with a soft spring; a placeholder while decoding. */
export function PhotoPreview({ src, width = 4, height = 3, busy = false }: PhotoPreviewProps) {
  if (!src) {
    return (
      <div className="relative aspect-4/3 w-full max-w-2xl overflow-hidden rounded-lg bg-stage-raised">
        <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-white/6 to-transparent" />
        <span className="sr-only">Reading your photo…</span>
      </div>
    );
  }
  return (
    <motion.div
      key={src}
      className="relative max-w-full overflow-hidden rounded-lg shadow-[0_24px_64px_rgb(0_0_0/0.45)]"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <Image
        src={src}
        alt="Your house photo"
        width={width}
        height={height}
        unoptimized
        loading="eager"
        className="block h-auto max-h-[44dvh] w-auto max-w-full object-contain @3xl:max-h-[calc(100dvh-14rem)]"
      />
      {busy && (
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-white/15 to-transparent" />
        </div>
      )}
    </motion.div>
  );
}
