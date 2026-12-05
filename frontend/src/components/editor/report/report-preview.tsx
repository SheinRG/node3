"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { REPORT_PAGES } from "@/lib/report/build-report";

export interface ReportPreviewProps {
  projectName: string;
  /** the redesigned image once generated, else the photo */
  imageSrc: string | null;
  total: string;
  band: string;
  stats: { label: string; value: string }[];
  hasAiRender: boolean;
}

const spring = { type: "spring", stiffness: 300, damping: 30 } as const;

/** Miniature A4 cover, so the user sees what they are about to download. */
function CoverThumbnail({ projectName, imageSrc, total, band }: Omit<ReportPreviewProps, "stats" | "hasAiRender">) {
  return (
    <div
      className="mx-auto flex aspect-[1/1.414] w-40 flex-col gap-2 rounded-md border border-line bg-paper p-3 shadow-soft sm:w-full"
      aria-hidden="true"
    >
      <span className="font-display text-[11px] leading-none text-ink">Facade</span>
      <span className="mt-1 text-[5px] font-bold tracking-[0.16em] text-primary uppercase">Renovation report</span>
      <span className="line-clamp-2 font-display text-sm leading-tight text-ink">{projectName || "Untitled project"}</span>
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-sm bg-line">
        {imageSrc ? <Image src={imageSrc} alt="" fill unoptimized sizes="200px" className="object-cover" /> : null}
      </div>
      <div className="rounded-sm border border-line bg-white px-1.5 py-1">
        <span className="block text-[5px] tracking-wider text-ink-muted uppercase">Estimated total</span>
        <span className="tabular block font-display text-[11px] leading-tight text-ink">{total}</span>
        <span className="tabular block text-[6px] font-bold text-primary">{band}</span>
      </div>
    </div>
  );
}

export function ReportPreview(props: ReportPreviewProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-[168px_1fr]">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={spring}>
        <CoverThumbnail {...props} />
      </motion.div>
      <div className="grid content-start gap-4">
        <dl className="grid grid-cols-3 gap-2">
          {props.stats.map((stat) => (
            <div key={stat.label} className="rounded-lg border border-line bg-paper px-2.5 py-2">
              <dt className="text-[11px] text-ink-muted">{stat.label}</dt>
              <dd className="tabular mt-0.5 truncate text-sm font-medium text-ink">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <div>
          <p className="mb-2 text-xs font-medium tracking-[0.12em] text-ink-muted uppercase">
            {REPORT_PAGES.length} sections, A4
          </p>
          <ol className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {REPORT_PAGES.map((page, i) => (
              <motion.li
                key={page}
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ ...spring, delay: 0.03 * i }}
                className="flex items-center gap-2 text-sm text-ink"
              >
                <Check className="size-3.5 shrink-0 text-sage" aria-hidden="true" />
                <span className="truncate">
                  {page}
                  {i === 1 && props.hasAiRender ? <span className="text-ink-muted"> + AI render</span> : null}
                </span>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
