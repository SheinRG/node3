"use client";

import { Loader2, RotateCw, Wand2 } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getMaterial, getVariant } from "@/data/materials";
import { AiError, getCapabilities, postAi, urlToDataUrl } from "@/lib/ai/client";
import { useEditorStore } from "@/stores/editor-store";
import { AiUnavailableDialog } from "../ai-unavailable-dialog";

const renderSchema = z.object({ image: z.string(), mimeType: z.string() });

function renderAssignments() {
  const { regions, designs, activeDesignId } = useEditorStore.getState();
  const design = designs.find((d) => d.id === activeDesignId);
  return regions.flatMap((r) => {
    const a = design?.assignments[r.id];
    const m = a ? getMaterial(a.materialId) : undefined;
    if (!a || !m) return [];
    return [{ regionType: r.type, regionLabel: r.label, materialName: m.name, variantName: getVariant(m, a.variantId)?.name ?? null, category: m.category }];
  });
}

/** Optional photorealistic render through the backend; explains itself when no AI key is set. */
export function AiRenderButton() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "running" | "done" | "error"; url?: string; error?: string }>({ status: "idle" });

  useEffect(() => {
    let alive = true;
    void getCapabilities().then((c) => alive && setEnabled(c.render.enabled));
    return () => {
      alive = false;
    };
  }, []);

  const run = async () => {
    if (!enabled) {
      setInfoOpen(true);
      return;
    }
    const { image, imageUrl } = useEditorStore.getState();
    if (!image || !imageUrl) return;
    setState({ status: "running" });
    try {
      const data = await urlToDataUrl(imageUrl);
      const result = await postAi("/api/render", { image: data, width: image.width, height: image.height, assignments: renderAssignments() }, renderSchema);
      setState({ status: "done", url: `data:${result.mimeType};base64,${result.image}` });
    } catch (error) {
      setState({ status: "error", error: error instanceof AiError ? error.message : "The render failed. Your preview is unaffected." });
    }
  };

  return (
    <>
      <Button variant="outline" className="w-full" onClick={() => void run()} disabled={state.status === "running"} title={enabled === false ? "Add an AI key to enable photorealistic renders" : undefined}>
        {state.status === "running" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Wand2 aria-hidden="true" />}
        {state.status === "running" ? "Rendering (up to a minute)…" : "Generate realistic render"}
      </Button>
      {state.status === "error" && (
        <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-xs">
          <p className="text-destructive">{state.error}</p>
          <Button size="sm" variant="outline" className="mt-2" onClick={() => void run()}>
            <RotateCw aria-hidden="true" /> Retry
          </Button>
        </div>
      )}
      <Dialog open={state.status === "done"} onOpenChange={(open) => !open && setState({ status: "idle" })}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">AI render</DialogTitle>
            <DialogDescription>AI render: details may differ from your actual structure.</DialogDescription>
          </DialogHeader>
          {state.url && (
            // eslint-disable-next-line @next/next/no-img-element -- data URL from the AI provider
            <img src={state.url} alt="Photorealistic AI render of the redesigned facade" className="w-full rounded-xl border" />
          )}
        </DialogContent>
      </Dialog>
      <AiUnavailableDialog open={infoOpen} onOpenChange={setInfoOpen} feature="render" />
    </>
  );
}
