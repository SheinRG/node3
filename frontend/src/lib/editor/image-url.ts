import { getSignedImageUrl } from "@/lib/projects/storage";
import { useEditorStore } from "@/stores/editor-store";

/** Gets a fresh signed URL for the project photo (e.g. after it expired or failed to load). */
export async function refreshEditorImageUrl(): Promise<void> {
  const { image, setImageUrl } = useEditorStore.getState();
  if (!image) return;
  setImageUrl(await getSignedImageUrl(image.path));
}
