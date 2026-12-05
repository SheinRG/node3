"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { ErrorCode, useDropzone, type FileRejection } from "react-dropzone";
import { IMAGE_ACCEPT, validateImageFile } from "@/lib/imaging/image-load";
import { cn } from "@/lib/utils";

interface PhotoDropzoneProps {
  onFile: (file: File) => void;
  onError: (message: string) => void;
  /** the whole area opens the file picker on click / Enter */
  interactive?: boolean;
  disabled?: boolean;
  label?: string;
  className?: string;
  children: (api: { open: () => void; dragging: boolean }) => ReactNode;
}

function pickFile(accepted: File[], rejections: FileRejection[]): { file: File } | { error: string } | null {
  const tooMany = rejections.some((r) => r.errors.some((e) => e.code === ErrorCode.TooManyFiles));
  if (tooMany || accepted.length + rejections.length > 1) return { error: "Drop one photo at a time." };
  const file = accepted[0] ?? rejections[0]?.file;
  if (!file) return null;
  const problem = validateImageFile(file);
  if (problem) return { error: problem };
  if (!accepted[0]) return { error: "Unsupported file type. Please upload a JPG, PNG or WEBP photo." };
  return { file };
}

/** Drop target with an animated "marching ants" border and accent glow while dragging. */
export function PhotoDropzone({
  onFile,
  onError,
  interactive = false,
  disabled = false,
  label = "Upload a photo of your house",
  className,
  children,
}: PhotoDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept: IMAGE_ACCEPT,
    multiple: false,
    disabled,
    noClick: !interactive,
    noKeyboard: !interactive,
    onDrop: (accepted, rejections) => {
      const result = pickFile(accepted, rejections);
      if (!result) return;
      if ("error" in result) onError(result.error);
      else onFile(result.file);
    },
  });

  const rootProps = interactive ? { role: "button", "aria-label": label } : {};

  return (
    <div
      {...getRootProps({
        ...rootProps,
        className: cn(
          "relative rounded-2xl outline-none",
          interactive && "cursor-pointer focus-visible:ring-3 focus-visible:ring-primary/50",
          className,
        ),
      })}
    >
      <input {...getInputProps({ "aria-label": label })} />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-2xl bg-primary/6 shadow-[0_0_0_1px_rgb(194_65_12/0.35),0_0_48px_rgb(194_65_12/0.28)]"
        initial={false}
        animate={{ opacity: isDragActive ? 1 : 0 }}
        transition={{ duration: 0.2 }}
      />
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <rect
          width="100%"
          height="100%"
          rx="16"
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="10 6"
          className={cn(
            "transition-[stroke] duration-200",
            isDragActive ? "animate-marching stroke-primary" : interactive ? "stroke-white/25" : "stroke-transparent",
          )}
        />
      </svg>
      {children({ open, dragging: isDragActive })}
    </div>
  );
}
