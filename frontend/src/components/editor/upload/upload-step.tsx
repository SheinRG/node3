"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useEditorSample } from "@/hooks/use-editor-sample";
import type { SampleId } from "@/lib/editor/samples";
import { useEditorUpload } from "@/hooks/use-editor-upload";
import { downscaleNote } from "@/lib/editor/upload-pipeline";
import { useEditorStore } from "@/stores/editor-store";
import { useEditorSaveNow } from "../editor-save-context";
import { EmptyDropzone } from "./empty-dropzone";
import { PhotoDropzone } from "./photo-dropzone";
import { PhotoPreview } from "./photo-preview";
import { QualityPanel } from "./quality-panel";
import { ReplacePhotoDialog } from "./replace-photo-dialog";

/** Step 1 on the dark stage: dropzone, then photo + quality checklist + upload. */
export function UploadStep({ sample }: { sample: SampleId | null }) {
  const saveNow = useEditorSaveNow();
  const { state, start, retryUpload, reset, fail } = useEditorUpload(saveNow);
  const image = useEditorStore((s) => s.image);
  const imageUrl = useEditorStore((s) => s.imageUrl);
  const storedReport = useEditorStore((s) => s.qualityReport);
  const setStep = useEditorStore((s) => s.setStep);
  const hasWork = useEditorStore(
    (s) => s.regions.length > 0 || s.scale.reference !== null || s.perspective.corners !== null,
  );
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const hasImage = image !== null && imageUrl !== null;
  useEditorSample(sample, image === null && state.phase === "idle", start, fail);

  const onFile = (file: File) => {
    if (hasWork) setPendingFile(file);
    else void start(file);
  };
  const onError = (message: string) => {
    if (hasImage) toast.error(message);
    else fail(message);
  };
  const onContinue = () => {
    if (!setStep(2)) toast.error("This photo can't be used for regions. Upload a clearer one.");
  };

  const confirmDialog = (
    <ReplacePhotoDialog
      open={pendingFile !== null}
      onCancel={() => setPendingFile(null)}
      onConfirm={() => {
        if (pendingFile) void start(pendingFile);
        setPendingFile(null);
      }}
    />
  );

  const reviewing = state.phase !== "idle" && !(state.phase === "error" && state.errorKind === "load");
  if (!reviewing && !hasImage) {
    return (
      <div className="absolute inset-0 overflow-y-auto p-4 sm:p-8">
        <PhotoDropzone interactive onFile={onFile} onError={onError} className="mx-auto max-w-3xl">
          {({ dragging }) => <EmptyDropzone dragging={dragging} error={state.error} />}
        </PhotoDropzone>
      </div>
    );
  }

  const photo = state.photo;
  const preview = photo
    ? { src: photo.previewUrl, width: photo.width, height: photo.height }
    : reviewing
      ? { src: null, width: 4, height: 3 }
      : { src: imageUrl, width: image?.width ?? 4, height: image?.height ?? 3 };

  return (
    <>
      <PhotoDropzone
        onFile={onFile}
        onError={onError}
        disabled={state.phase === "processing" || state.phase === "uploading"}
        className="absolute inset-0 rounded-none"
      >
        {({ open }) => (
          <div className="@container absolute inset-0 overflow-y-auto">
            <div className="mx-auto flex min-h-full max-w-6xl flex-col items-center justify-center gap-6 p-4 sm:p-8 @3xl:flex-row">
              <div className="flex min-w-0 flex-1 items-center justify-center">
                <PhotoPreview
                  src={preview.src}
                  width={preview.width}
                  height={preview.height}
                  busy={state.phase === "processing" || state.phase === "uploading"}
                />
              </div>
              <div className="w-full max-w-md shrink-0 @3xl:w-90">
                <QualityPanel
                  phase={reviewing ? state.phase : "existing"}
                  report={photo?.report ?? (reviewing ? null : storedReport)}
                  note={photo ? downscaleNote(photo) : null}
                  error={state.error}
                  hasExistingPhoto={hasImage}
                  onRetryUpload={retryUpload}
                  onChooseAnother={open}
                  onKeepCurrent={reset}
                  onContinue={onContinue}
                />
              </div>
            </div>
          </div>
        )}
      </PhotoDropzone>
      {confirmDialog}
    </>
  );
}
