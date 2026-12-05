"use client";

import { ImagePlus } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Contents of the first-run dropzone on the dark stage. */
export function EmptyDropzone({ dragging, error }: { dragging: boolean; error: string | null }) {
  return (
    <div className="flex min-h-[min(420px,60dvh)] flex-col items-center justify-center px-6 py-12 text-center">
      <motion.span
        aria-hidden="true"
        className={cn(
          "flex size-14 items-center justify-center rounded-2xl border transition-colors",
          dragging ? "border-primary/60 bg-primary/15 text-orange-200" : "border-stage-line bg-stage-raised text-stone-300",
        )}
        animate={{ y: dragging ? -4 : 0, scale: dragging ? 1.06 : 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <ImagePlus className="size-6" />
      </motion.span>
      <p className="mt-5 font-display text-3xl text-stone-50">
        {dragging ? "Drop to upload" : "Drop a photo of your house"}
      </p>
      <p className="mt-2 text-sm text-stone-400">
        or <span className="font-medium text-orange-300 underline-offset-4 hover:underline">browse your files</span>
        {" · "}JPG, PNG or WEBP up to 15 MB
      </p>
      {error && (
        <p role="alert" className="mt-5 max-w-md rounded-lg bg-primary/15 px-3 py-2 text-sm text-orange-200">
          {error}
        </p>
      )}
    </div>
  );
}
