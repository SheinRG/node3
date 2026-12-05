"use client";

import { KeyRound } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Explains an optional AI feature that needs a backend key (instead of a dead button). */
export function AiUnavailableDialog({
  open,
  onOpenChange,
  feature,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature: "render" | "detect";
}) {
  const what = feature === "render" ? "photorealistic AI renders" : "AI auto-detect";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <span className="mb-2 inline-flex size-10 items-center justify-center rounded-xl bg-terracotta-soft text-primary">
            <KeyRound className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle className="font-display text-2xl">Add an AI key to enable {what}</DialogTitle>
          <DialogDescription className="leading-relaxed">
            {feature === "render"
              ? "The instant preview already shows your materials on the real photo. A photorealistic render is an optional extra that runs on the Facade backend with a Gemini or Replicate key."
              : "Smart select and the polygon tool work without any key. Auto-detect is an optional extra: the Facade backend asks a vision model to find walls, windows and doors, then refines each one."}
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-xl border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
          Set <code className="font-mono text-[12.5px] text-foreground">GEMINI_API_KEY</code>
          {feature === "render" && (
            <>
              {" "}(or <code className="font-mono text-[12.5px] text-foreground">REPLICATE_API_TOKEN</code>)
            </>
          )}{" "}
          in <code className="font-mono text-[12.5px] text-foreground">backend/.env</code>, point{" "}
          <code className="font-mono text-[12.5px] text-foreground">NEXT_PUBLIC_API_URL</code> at the backend and sign in
          with Supabase. See the README for details.
        </div>
      </DialogContent>
    </Dialog>
  );
}
